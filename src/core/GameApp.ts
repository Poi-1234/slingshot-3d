import * as THREE from 'three';
import {
  PHYSICS_CONFIG,
  type AimState,
  type BirdType,
  type GamePhase,
  type GameSettings,
  type LevelBlueprint,
  type RadarSnapshot,
  type Vec3,
} from './types';
import {
  ensureRapierInit,
  PhysicsWorld,
  type CollisionImpulseEvent,
} from '../physics/PhysicsWorld';
import { BIRD_SPECS, BLOCK_MATERIALS, PIG_SPECS } from '../physics/materials';
import { computeLaunchVelocity } from '../aim/ballistics';
import { AimAssist } from '../aim/AimAssist';
import { InputController } from '../input/InputController';
import { CameraDirector } from '../camera/CameraDirector';
import { Environment } from '../entities/Environment';
import { Slingshot } from '../entities/Slingshot';
import { createBirdVisual, createEggVisual, type ActiveBird } from '../entities/Bird';
import { createPigVisual, type ActivePig } from '../entities/Pig';
import { applyBlockDamagedVisual, createBlockMesh, type ActiveBlock } from '../entities/Block';
import {
  createBoulderVisual,
  createSpringPadVisual,
  type ActiveBoulder,
  type ActiveSpringPad,
} from '../entities/Props';
import { VfxManager } from '../entities/VfxManager';
import { AssetManager } from '../assets/AssetManager';
import { AudioManager } from '../audio/AudioManager';
import { RadarMinimap } from '../ui/RadarMinimap';
import { HudController, type LevelProgress } from '../ui/HudController';
import { LevelBuilder } from '../ui/LevelBuilder';
import { CAMPAIGN_LEVELS } from '../levels/levels';
import { generateEndlessLevel } from '../levels/procedural';

const PROGRESS_STORAGE_KEY = 'slingshot3d_progress_v1';
const ENDLESS_BEST_KEY = 'slingshot3d_endless_best_v1';

interface ActiveVortex {
  origin: Vec3;
  remaining: number;
  radius: number;
}

export class GameApp {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly assets = new AssetManager();
  private readonly audio = new AudioManager();
  private readonly radar: RadarMinimap;
  private readonly hud: HudController;
  private readonly builder: LevelBuilder;
  private readonly environment: Environment;
  private readonly vfx: VfxManager;
  private readonly aimAssist: AimAssist;
  private readonly input: InputController;

  private physics: PhysicsWorld | null = null;
  private slingshot: Slingshot | null = null;
  private cameraDirector: CameraDirector | null = null;

  private gameMode: 'campaign' | 'endless' | 'custom' = 'campaign';
  private endlessWave = 1;
  private bestEndlessWave = 0;
  private currentLevelIdx = 0;
  private level: LevelBlueprint = CAMPAIGN_LEVELS[0];
  private progressMap: Record<number, LevelProgress> = {};
  private phase: GamePhase = 'intro';
  private settings: GameSettings = {
    invertX: true,
    invertY: true,
    fullArc: false,
    sensitivity: 1.0,
    volume: 0.7,
  };

  private blocks = new Map<string, ActiveBlock>();
  private pigs = new Map<string, ActivePig>();
  private boulders = new Map<string, ActiveBoulder>();
  private springs = new Map<string, ActiveSpringPad>();
  private activeBirds: ActiveBird[] = [];
  private activeVortices: ActiveVortex[] = [];

  private currentBirdIdx = 0;
  private score = 0;
  private shotPigKills = 0;
  private levelElapsed = 0;
  private oinkTimer = 4.5;
  private settleTimer = 0;
  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private physicsAccumulator = 0;
  private lastFrameMs = 0;
  private animFrameId = 0;
  private lastShotPoints: Vec3[] = [];
  private birdSeq = 0;

  constructor(canvas: HTMLCanvasElement, radarCanvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 220);

    this.progressMap = this.loadProgress();
    this.bestEndlessWave = this.loadBestEndlessWave();
    this.environment = new Environment(this.scene);
    this.vfx = new VfxManager(this.scene);
    this.aimAssist = new AimAssist(this.scene);
    this.radar = new RadarMinimap(radarCanvas);

    this.hud = new HudController(this.settings, {
      onRestart: () => {
        if (this.gameMode === 'endless') {
          this.loadEndlessWave(this.endlessWave);
        } else if (this.gameMode === 'custom') {
          this.loadLevel(this.level);
        } else {
          this.loadLevelByIndex(this.currentLevelIdx);
        }
      },
      onSelectLevel: (idx) => {
        this.gameMode = 'campaign';
        this.loadLevelByIndex(idx);
      },
      onNextLevel: () => {
        if (this.gameMode === 'endless') {
          this.loadEndlessWave(this.endlessWave + 1);
        } else if (this.gameMode === 'custom') {
          this.openBuilder();
        } else {
          const nextIdx = (this.currentLevelIdx + 1) % CAMPAIGN_LEVELS.length;
          this.loadLevelByIndex(nextIdx);
        }
      },
      onStartEndless: () => this.loadEndlessWave(1),
      onOpenBuilder: () => this.openBuilder(),
      onAudioButtonClick: () => {
        if (this.audio.getUiState() === 'locked') {
          this.audio.playUnlockChime();
          this.hud.showBanner('SOUND ENABLED!', 1100);
        } else {
          const muted = this.audio.toggleMute();
          this.hud.showBanner(muted ? 'AUDIO MUTED (M)' : 'SOUND ON (M)', 1000);
        }
      },
      onSettingsChanged: (next) => {
        this.settings = next;
        this.audio.setVolume(next.volume);
        if (this.phase === 'aiming') {
          this.refreshAimPreview(this.input.getAimState());
        }
      },
    });

    this.hud.setEndlessBestWave(this.bestEndlessWave);
    this.audio.onStateChange((state) => this.hud.setAudioUiState(state));

    this.builder = new LevelBuilder(this.scene, this.camera, canvas, this.assets, {
      onBiomeChange: (b) => this.environment.applyBiome(b),
      onPlayTest: (bp) => {
        this.hud.setBuilderUiActive(false);
        this.gameMode = 'custom';
        this.loadLevel(bp);
      },
      onExit: () => {
        this.hud.setBuilderUiActive(false);
        this.loadLevel(this.level);
      },
      onNotify: (msg) => this.hud.showBanner(msg, 1400),
    });

    this.input = new InputController(canvas, {
      getPhase: () => (this.builder.isActive() ? 'victory' : this.phase),
      getSettings: () => this.settings,
      onStartAim: (aim) => this.handleStartAim(aim),
      onUpdateAim: (aim) => this.handleUpdateAim(aim),
      onLaunch: (aim) => this.handleLaunch(aim),
      onCancelAim: () => this.handleCancelAim(),
      onScoutDrag: (dx, dy) => this.cameraDirector?.applyScoutDrag(dx, dy),
      onTriggerPowerOrSkip: () => this.handlePowerOrSkip(),
      onRestart: () => {
        if (this.builder.isActive()) return;
        if (this.gameMode === 'endless') this.loadEndlessWave(this.endlessWave);
        else if (this.gameMode === 'custom') this.loadLevel(this.level);
        else this.loadLevelByIndex(this.currentLevelIdx);
      },
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.hud.showBanner(muted ? 'AUDIO MUTED (M)' : 'AUDIO UNMUTED (M)', 1000);
      },
    });

    window.addEventListener('resize', this.onResize);
  }

  public async start(): Promise<void> {
    await ensureRapierInit();
    await this.assets.preload([
      'slingshot_fork',
      'bird_red',
      'bird_yellow',
      'bird_blue',
      'bird_black',
      'bird_white',
      'bird_purple',
      'pig_grunt',
      'pig_helmet',
      'pig_king',
      'prop_boulder',
    ]);
    this.loadLevelByIndex(0);
    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  public loadLevelByIndex(index: number): void {
    this.gameMode = 'campaign';
    const safeIdx = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, index));
    this.currentLevelIdx = safeIdx;
    this.loadLevel(CAMPAIGN_LEVELS[safeIdx]);
  }

  public loadEndlessWave(wave: number): void {
    this.gameMode = 'endless';
    this.endlessWave = Math.max(1, wave);
    const bp = generateEndlessLevel(this.endlessWave);
    this.loadLevel(bp);
  }

  public openBuilder(): void {
    this.cleanupLevel();
    this.hud.hideAimHud();
    this.hud.hideResult();
    this.hud.setBuilderUiActive(true);
    this.builder.open();
    this.hud.showBanner('3D BUILDER — CLICK PAD TO PLACE · PLAY TEST ANYTIME', 2600);
  }

  public getDebugState(): {
    levelId: number;
    phase: GamePhase;
    score: number;
    alivePigs: number;
    aliveBlocks: number;
    currentBirdIdx: number;
  } {
    let alivePigs = 0;
    for (const p of this.pigs.values()) if (p.alive) alivePigs++;
    let aliveBlocks = 0;
    for (const b of this.blocks.values()) if (b.alive) aliveBlocks++;
    return {
      levelId: this.level.id,
      phase: this.phase,
      score: this.score,
      alivePigs,
      aliveBlocks,
      currentBirdIdx: this.currentBirdIdx,
    };
  }

  public loadLevel(blueprint: LevelBlueprint): void {
    this.cleanupLevel();
    this.level = blueprint;
    this.environment.applyBiome(blueprint.biome);
    this.physics = new PhysicsWorld();

    this.slingshot = new Slingshot(blueprint.slingshotPos, this.assets);
    this.slingshot.addToScene(this.scene);

    this.cameraDirector = new CameraDirector(
      this.camera,
      blueprint.slingshotPos,
      blueprint.fortressCenter,
    );
    this.cameraDirector.startIntro();

    for (const b of blueprint.blocks) {
      const { body, collider } = this.physics.createBlockBody(
        b.id,
        b.material,
        b.position,
        b.size,
        b.rotationY ?? 0,
      );
      const { mesh, meshMat } = createBlockMesh(b.material, b.size);
      mesh.position.set(b.position.x, b.position.y, b.position.z);
      if (b.rotationY) mesh.rotation.y = b.rotationY;
      this.scene.add(mesh);

      const spec = BLOCK_MATERIALS[b.material];
      this.blocks.set(b.id, {
        id: b.id,
        material: b.material,
        size: b.size,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        alive: true,
        damaged: false,
        mesh,
        meshMat,
        body,
        collider,
      });
    }

    for (const p of blueprint.pigs) {
      const { body, collider } = this.physics.createPigBody(p.id, p.tier, p.position);
      const { group, bodyMat, dizzyGroup } = createPigVisual(p.tier, this.assets);
      group.position.set(p.position.x, p.position.y, p.position.z);
      this.scene.add(group);

      const spec = PIG_SPECS[p.tier];
      this.pigs.set(p.id, {
        id: p.id,
        tier: p.tier,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        alive: true,
        damaged: false,
        mesh: group,
        body,
        collider,
        bodyMat,
        dizzyGroup,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    // Build Rolling Boulders
    for (const bo of blueprint.boulders ?? []) {
      const { body, collider } = this.physics.createBoulderBody(bo.id, bo.position, bo.radius);
      const mesh = createBoulderVisual(bo.radius, this.assets);
      mesh.position.set(bo.position.x, bo.position.y, bo.position.z);
      this.scene.add(mesh);
      this.boulders.set(bo.id, {
        id: bo.id,
        radius: bo.radius,
        alive: true,
        mesh,
        body,
        collider,
      });
    }

    // Build Spring Bounce Pads
    for (const sp of blueprint.springs ?? []) {
      const { body, collider } = this.physics.createSpringPadBody(sp.id, sp.position);
      const mesh = createSpringPadVisual();
      mesh.position.set(sp.position.x, sp.position.y, sp.position.z);
      this.scene.add(mesh);
      this.springs.set(sp.id, {
        id: sp.id,
        position: sp.position,
        bounceVelocity: sp.bounceVelocity,
        mesh,
        body,
        collider,
        bounceAnim: 0,
        cooldown: 0,
      });
    }

    this.score = 0;
    this.shotPigKills = 0;
    this.currentBirdIdx = 0;
    this.levelElapsed = 0;
    this.settleTimer = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.physicsAccumulator = 0;
    this.lastShotPoints = [];
    this.activeVortices = [];
    this.phase = 'intro';

    this.input.resetAim();
    this.aimAssist.hideActiveArc();
    this.aimAssist.clearGhostTrail();
    this.audio.stopFlightWind();
    this.hud.hideAimHud();
    this.hud.hideResult();

    this.loadNextBirdInSlingshot();
    this.refreshHud();
    this.hud.renderLevelGrid(CAMPAIGN_LEVELS, this.currentLevelIdx, this.progressMap);
    const bannerLabel =
      this.gameMode === 'endless'
        ? `${blueprint.name.toUpperCase()}`
        : this.gameMode === 'custom'
          ? 'CUSTOM FORTRESS — PLAY TEST!'
          : `LEVEL ${blueprint.id}: ${blueprint.name.toUpperCase()}`;
    this.hud.showBanner(bannerLabel, 2400);
  }

  private cleanupLevel(): void {
    this.audio.stopFlightWind();
    this.vfx.clear();
    this.activeVortices = [];

    for (const b of this.blocks.values()) {
      this.scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.meshMat.dispose();
    }
    this.blocks.clear();

    for (const p of this.pigs.values()) {
      this.scene.remove(p.mesh);
    }
    this.pigs.clear();

    for (const bo of this.boulders.values()) {
      this.scene.remove(bo.mesh);
    }
    this.boulders.clear();

    for (const sp of this.springs.values()) {
      this.scene.remove(sp.mesh);
    }
    this.springs.clear();

    for (const bird of this.activeBirds) {
      this.scene.remove(bird.mesh);
    }
    this.activeBirds = [];

    if (this.slingshot) {
      this.slingshot.dispose(this.scene);
      this.slingshot = null;
    }

    if (this.physics) {
      this.physics.dispose();
      this.physics = null;
    }
  }

  private loadNextBirdInSlingshot(): void {
    if (!this.slingshot) return;
    if (this.currentBirdIdx < this.level.birds.length) {
      const birdType = this.level.birds[this.currentBirdIdx];
      this.slingshot.loadBird(birdType, this.assets, this.scene);
    } else {
      this.slingshot.clearLoadedBird(this.scene);
    }
    this.hud.renderBirdQueue(this.level.birds, this.currentBirdIdx);
  }

  private handleStartAim(aim: AimState): void {
    if (this.currentBirdIdx >= this.level.birds.length) return;
    this.audio.unlock();
    if (this.phase === 'intro') {
      this.cameraDirector?.skipIntro();
    }
    this.phase = 'aiming';
    this.cameraDirector?.snapBehindSlingshot();
    this.slingshot?.setAimPose(aim);
    this.refreshAimPreview(aim);
    this.audio.playStretchTick(aim.power);
  }

  private handleUpdateAim(aim: AimState): void {
    if (this.phase !== 'aiming') return;
    this.slingshot?.setAimPose(aim);
    this.refreshAimPreview(aim);
    this.audio.playStretchTick(aim.power);
  }

  private refreshAimPreview(aim: AimState): void {
    if (!this.slingshot || !this.physics) return;
    const origin = this.slingshot.getLoadedBirdPosition();
    const res = this.aimAssist.updateTrajectory(origin, aim, this.physics, this.settings.fullArc);
    this.lastShotPoints = res.points;
    this.hud.showAimHud(aim, res.hitMaterial);
  }

  private handleCancelAim(): void {
    this.phase = 'idle';
    this.aimAssist.hideActiveArc();
    this.hud.hideAimHud();
    this.hud.showBanner('SHOT CANCELLED', 900);
  }

  private handleLaunch(aim: AimState): void {
    if (!this.slingshot || !this.physics) return;
    if (this.currentBirdIdx >= this.level.birds.length) return;

    const birdType = this.level.birds[this.currentBirdIdx];
    const origin = this.slingshot.getLoadedBirdPosition();
    const vel = computeLaunchVelocity(aim);

    if (this.lastShotPoints.length > 0) {
      this.aimAssist.recordGhostTrail(this.lastShotPoints);
    }
    this.vfx.clearFlightPuffs();
    this.aimAssist.hideActiveArc();
    this.hud.hideAimHud();
    this.slingshot.clearLoadedBird(this.scene);
    this.slingshot.triggerSnapRelease();

    const bird = this.spawnFlyingBird(birdType, origin, vel, true);
    this.activeBirds.push(bird);
    this.currentBirdIdx += 1;
    this.shotPigKills = 0;
    this.phase = 'flying';
    this.settleTimer = 0;

    const pitchMap: Record<BirdType, number> = {
      red: 1.0,
      yellow: 1.25,
      blue: 1.48,
      black: 0.72,
      white: 0.92,
      purple: 1.12,
    };
    this.audio.playLaunch(pitchMap[birdType]);
    this.hud.renderBirdQueue(this.level.birds, this.currentBirdIdx);
    const spec = BIRD_SPECS[birdType];
    this.hud.showBanner(`${spec.name.toUpperCase()} — LMB / SPACE: ${spec.powerLabel.toUpperCase()}`, 2000);
  }

  private spawnFlyingBird(
    type: BirdType,
    origin: Vec3,
    vel: Vec3,
    isPrimary: boolean,
    radiusOverride?: number,
  ): ActiveBird {
    const id = `bird_${++this.birdSeq}`;
    const { body, collider } = this.physics!.createBirdBody(id, type, origin, vel, radiusOverride);
    const mesh = createBirdVisual(type, this.assets, radiusOverride);
    mesh.position.set(origin.x, origin.y, origin.z);
    this.scene.add(mesh);

    return {
      id,
      type,
      mesh,
      body,
      collider,
      hasCollided: false,
      powerUsed: false,
      age: 0,
      postImpactAge: 0,
      isPrimary,
      puffAccumulator: 0,
    };
  }

  private spawnDroppedEgg(origin: Vec3, horizontalVel: Vec3): ActiveBird {
    const id = `egg_${++this.birdSeq}`;
    const vel: Vec3 = { x: horizontalVel.x * 0.25, y: -15.5, z: horizontalVel.z * 0.25 };
    const { body, collider } = this.physics!.createEggBody(id, origin, vel);
    const mesh = createEggVisual();
    mesh.position.set(origin.x, origin.y, origin.z);
    this.scene.add(mesh);

    return {
      id,
      type: 'white',
      mesh,
      body,
      collider,
      hasCollided: false,
      powerUsed: true,
      age: 0,
      postImpactAge: 0,
      isPrimary: false,
      isEgg: true,
      puffAccumulator: 0,
    };
  }

  private handlePowerOrSkip(): void {
    if (this.phase === 'intro') {
      this.cameraDirector?.skipIntro();
      this.phase = 'idle';
      this.hud.hideBanner();
      return;
    }

    if (this.phase === 'flying') {
      const primary = this.activeBirds.find((b) => b.isPrimary);
      if (primary && !primary.powerUsed && !primary.hasCollided) {
        this.activateBirdPower(primary);
        return;
      }
      if (primary && primary.hasCollided && primary.postImpactAge > 0.6) {
        this.advanceToNextTurn();
      }
      return;
    }

    if (this.phase === 'impact' || this.phase === 'settling') {
      // Allow detonating Black Boomer early while fuse is ticking
      const blackBird = this.activeBirds.find((b) => b.type === 'black' && !b.powerUsed);
      if (blackBird) {
        this.activateBirdPower(blackBird);
        return;
      }
      if (this.settleTimer > 0.45 && this.activeVortices.length === 0) {
        this.advanceToNextTurn();
      }
    }
  }

  private activateBirdPower(bird: ActiveBird): void {
    if (!this.physics) return;
    bird.powerUsed = true;
    bird.fuseTimer = undefined;
    const pos = bird.body.translation();
    const vel = bird.body.linvel();
    const origin: Vec3 = { x: pos.x, y: pos.y, z: pos.z };

    if (bird.type === 'red') {
      this.audio.playPower('sonic');
      this.vfx.spawnShockwave(origin, 0xf43f5e, 7.2, 0.4);
      this.cameraDirector?.addShake(0.38);
      const hits = this.physics.applyRadialImpulse(origin, 6.4, 17, 0.42);
      for (const h of hits) {
        if (h.tag.kind === 'block') this.damageBlock(h.tag.id, 26 * h.falloff, h.pos);
        if (h.tag.kind === 'pig') this.damagePig(h.tag.id, 20 * h.falloff, h.pos);
      }
      this.hud.showBanner('SONIC PUSH!', 950);
    } else if (bird.type === 'yellow') {
      this.audio.playPower('dash');
      const speed = Math.hypot(vel.x, vel.y, vel.z) || 1;
      const boost = 46;
      bird.body.setLinvel(
        { x: (vel.x / speed) * boost, y: (vel.y / speed) * boost * 0.6, z: (vel.z / speed) * boost },
        true,
      );
      this.vfx.spawnFeatherBurst(origin, 0xfacc15, 16);
      this.hud.showBanner('SUPERSONIC DASH!', 950);
    } else if (bird.type === 'blue') {
      this.audio.playPower('split');
      this.vfx.spawnFeatherBurst(origin, 0x38bdf8, 14);
      const offsets: Array<{ dx: number; dy: number; vx: number; vy: number }> = [
        { dx: -0.75, dy: 0.15, vx: -3.4, vy: 1.6 },
        { dx: 0.75, dy: 0.15, vx: 3.4, vy: 1.6 },
      ];
      for (const o of offsets) {
        const clone = this.spawnFlyingBird(
          'blue',
          { x: origin.x + o.dx, y: origin.y + o.dy, z: origin.z },
          { x: vel.x + o.vx, y: vel.y + o.vy, z: vel.z },
          false,
          0.32,
        );
        clone.powerUsed = true;
        this.activeBirds.push(clone);
      }
      this.hud.showBanner('TRIO 3D SPLIT!', 950);
    } else if (bird.type === 'black') {
      this.audio.playPower('bomb');
      this.triggerExplosion(origin, 6.6, 28, 145);
      this.hud.showBanner('BOOMER BLAST!', 1050);
    } else if (bird.type === 'white') {
      // Drop explosive egg straight down + rocket White bird upward & forward!
      this.audio.playPower('egg');
      const egg = this.spawnDroppedEgg(
        { x: origin.x, y: origin.y - 0.6, z: origin.z },
        { x: vel.x, y: 0, z: vel.z },
      );
      this.activeBirds.push(egg);
      bird.body.setLinvel({ x: vel.x * 1.15, y: Math.max(14, vel.y + 15), z: vel.z * 1.25 }, true);
      this.vfx.spawnFeatherBurst(origin, 0xf8fafc, 14);
      this.hud.showBanner('EGG DROP!', 950);
    } else if (bird.type === 'purple') {
      // 3D-Exclusive Gravity Well: pulls blocks & pigs inward for 1.35s, then flings them!
      this.audio.playPower('vortex');
      this.vfx.spawnVortexVisual(origin, 1.35);
      this.activeVortices.push({ origin, remaining: 1.35, radius: 8.5 });
      bird.body.setLinvel({ x: vel.x * 0.2, y: 2.0, z: vel.z * 0.2 }, true);
      this.cameraDirector?.addShake(0.3);
      this.hud.showBanner('GRAVITY VORTEX!', 1300);
    }
  }

  private handleCollision(ev: CollisionImpulseEvent): void {
    if (this.levelElapsed < PHYSICS_CONFIG.SETTLE_GRACE_SEC) return;

    const { a, b, impactSpeed, point } = ev;

    const birdTag = a.kind === 'bird' ? a : b.kind === 'bird' ? b : null;
    const springTag = a.kind === 'spring' ? a : b.kind === 'spring' ? b : null;
    let impactingBird: ActiveBird | null = null;

    // Spring Bounce Pad trick-shot! Keeps bird airborne & power-ready!
    if (birdTag && springTag) {
      const bird = this.activeBirds.find((x) => x.id === birdTag.id);
      const pad = this.springs.get(springTag.id);
      if (bird && pad && pad.cooldown <= 0 && !bird.isEgg) {
        pad.cooldown = 0.45;
        pad.bounceAnim = 1.0;
        bird.body.setLinvel(
          {
            x: pad.bounceVelocity.x,
            y: pad.bounceVelocity.y,
            z: pad.bounceVelocity.z,
          },
          true,
        );
        this.audio.playSpringBoing(pad.position.x);
        this.vfx.spawnShockwave(pad.position, 0xec4899, 4.5, 0.35);
        this.hud.showBanner('SPRING BOUNCE!', 1000);
        return;
      }
    }

    if (birdTag) {
      impactingBird = this.activeBirds.find((x) => x.id === birdTag.id) ?? null;
      if (impactingBird && !impactingBird.hasCollided) {
        impactingBird.hasCollided = true;

        // Explosive egg detonates immediately on first hit!
        if (impactingBird.isEgg) {
          this.triggerExplosion(point, 5.8, 25, 115);
          this.scene.remove(impactingBird.mesh);
          this.physics?.removeBody(impactingBird.body, impactingBird.collider);
          this.activeBirds = this.activeBirds.filter((x) => x.id !== impactingBird!.id);
          if (this.phase === 'flying') {
            this.phase = 'impact';
            this.settleTimer = 0;
          }
          return;
        }

        // Black Boomer arms a 1.35s automatic fuse after landing if not yet detonated!
        if (impactingBird.type === 'black' && !impactingBird.powerUsed) {
          impactingBird.fuseTimer = 1.35;
          this.hud.showBanner('FUSE LIT! (CLICK TO DETONATE NOW)', 1200);
        }

        this.vfx.spawnFeatherBurst(point, BIRD_SPECS[impactingBird.type].color, 12);
        this.audio.stopFlightWind();
        if (impactingBird.isPrimary && this.phase === 'flying') {
          this.phase = 'impact';
          this.settleTimer = 0;
          if (impactSpeed > 12) {
            this.hitStopTimer = 0.04;
            this.cameraDirector?.addShake(Math.min(0.65, impactSpeed / 30));
          }
        }
      }
    }

    const applyEntityDamage = (target: typeof a, other: typeof b): void => {
      let mult = 1.0;
      if (other.kind === 'boulder') {
        mult = 1.95;
      } else if (other.kind === 'bird') {
        mult = 1.85;
        if (impactingBird && target.kind === 'block') {
          if (impactingBird.type === 'yellow' && target.material === 'wood') mult = 3.2;
          if (impactingBird.type === 'blue' && target.material === 'glass') mult = 3.6;
          if (impactingBird.type === 'black' && target.material === 'stone') mult = 3.0;
        }
      }
      const effSpeed = impactSpeed * mult;

      if (target.kind === 'block') {
        const block = this.blocks.get(target.id);
        if (!block || !block.alive) return;
        const spec = BLOCK_MATERIALS[block.material];
        if (effSpeed < spec.damageThreshold) return;
        const dmg = (effSpeed - spec.damageThreshold) * 4.2;
        this.damageBlock(block.id, dmg, point, Math.min(1, effSpeed / 22));
      } else if (target.kind === 'pig') {
        const pig = this.pigs.get(target.id);
        if (!pig || !pig.alive) return;
        const spec = PIG_SPECS[pig.tier];
        if (effSpeed < spec.damageThreshold) return;
        const dmg = (effSpeed - spec.damageThreshold) * 4.8;
        this.damagePig(pig.id, dmg, point);
      }
    };

    applyEntityDamage(a, b);
    applyEntityDamage(b, a);
  }

  private damageBlock(id: string, dmg: number, point: Vec3, audioIntensity = 0.6): void {
    const block = this.blocks.get(id);
    if (!block || !block.alive || !this.physics) return;

    block.hp -= dmg;
    const spec = BLOCK_MATERIALS[block.material];

    if (block.hp <= 0) {
      block.alive = false;
      const t = block.body.translation();
      const pos: Vec3 = { x: t.x, y: t.y, z: t.z };

      this.scene.remove(block.mesh);
      block.mesh.geometry.dispose();
      block.meshMat.dispose();
      this.physics.removeBody(block.body, block.collider);

      if (block.material === 'tnt') {
        this.score += spec.scoreValue;
        this.hud.spawnScorePopup(pos, `+${spec.scoreValue} TNT!`, this.camera, 'tnt');
        this.triggerExplosion(pos, 5.4, 24, 95);
      } else {
        this.score += spec.scoreValue;
        this.audio.playMaterialImpact(block.material, true, audioIntensity, pos.x);
        this.vfx.spawnDebrisBurst(pos, spec.color, block.material === 'glass' ? 16 : 12, 9);
        this.hud.spawnScorePopup(pos, `+${spec.scoreValue}`, this.camera, 'block');
      }
      this.refreshHud();
    } else {
      this.audio.playMaterialImpact(block.material, false, audioIntensity * 0.7, point.x);
      if (!block.damaged && block.hp < block.maxHp * 0.6) {
        applyBlockDamagedVisual(block);
        this.vfx.spawnDebrisBurst(point, spec.color, 4, 4);
      }
    }
  }

  private damagePig(id: string, dmg: number, _point: Vec3): void {
    const pig = this.pigs.get(id);
    if (!pig || !pig.alive || !this.physics) return;

    pig.hp -= dmg;
    if (pig.hp <= 0) {
      this.killPig(pig);
    } else if (!pig.damaged && pig.hp < pig.maxHp * 0.65) {
      pig.damaged = true;
      pig.bodyMat.color.setHex(0x84cc16);
      pig.dizzyGroup.visible = true;
      this.audio.playPigHit();
    }
  }

  private killPig(pig: ActivePig): void {
    if (!pig.alive || !this.physics) return;
    pig.alive = false;
    this.shotPigKills += 1;
    const t = pig.body.translation();
    const pos: Vec3 = { x: t.x, y: t.y, z: t.z };

    this.scene.remove(pig.mesh);
    this.physics.removeBody(pig.body, pig.collider);

    const spec = PIG_SPECS[pig.tier];
    this.score += spec.scoreValue;
    this.audio.playPigPop(pos.x);
    this.vfx.spawnPigPop(pos);
    this.hud.spawnScorePopup(pos, `+${spec.scoreValue}`, this.camera, 'pig');

    if (this.shotPigKills === 2) {
      this.hud.showBanner('DOUBLE POP!', 1100);
    } else if (this.shotPigKills === 3) {
      this.hud.showBanner('TRIPLE POP!!', 1200);
    } else if (this.shotPigKills >= 4) {
      this.hud.showBanner('MEGA WIPEOUT!!!', 1400);
    }

    if (pig.tier === 'helmet' || pig.tier === 'king') {
      this.slowMoTimer = 0.25;
      this.cameraDirector?.addShake(0.45);
    }
    this.refreshHud();
  }

  private triggerExplosion(
    origin: Vec3,
    radius: number,
    impulse: number,
    maxDmg: number,
    colorOverride?: number,
  ): void {
    if (!this.physics) return;
    this.audio.playExplosion(origin.x);
    this.vfx.spawnExplosion(origin, radius, colorOverride);
    this.cameraDirector?.addShake(0.85);
    this.slowMoTimer = 0.26;

    const affected = this.physics.applyRadialImpulse(origin, radius, impulse, 0.55);
    for (const hit of affected) {
      const dmg = maxDmg * (0.25 + 0.75 * hit.falloff);
      if (hit.tag.kind === 'block') {
        this.damageBlock(hit.tag.id, dmg, hit.pos, 1.0);
      } else if (hit.tag.kind === 'pig') {
        this.damagePig(hit.tag.id, dmg, hit.pos);
      }
    }
  }

  private advanceToNextTurn(): void {
    this.audio.stopFlightWind();
    this.vfx.clearFlightPuffs();
    for (const bird of this.activeBirds) {
      const t = bird.body.translation();
      this.vfx.spawnFeatherBurst({ x: t.x, y: t.y, z: t.z }, BIRD_SPECS[bird.type].color, 7);
      this.scene.remove(bird.mesh);
      this.physics?.removeBody(bird.body, bird.collider);
    }
    this.activeBirds = [];

    const alivePigs = this.countAlivePigs();
    if (alivePigs === 0) {
      this.phase = 'victory';
      const unusedBirds = Math.max(0, this.level.birds.length - this.currentBirdIdx);
      this.score += unusedBirds * 10000;
      const stars =
        this.score >= this.level.starThresholds[2]
          ? 3
          : this.score >= this.level.starThresholds[1]
            ? 2
            : 1;
      if (this.gameMode === 'campaign') {
        this.saveLevelProgress(this.level.id, stars, this.score);
      } else if (this.gameMode === 'endless') {
        this.saveBestEndlessWave(this.endlessWave);
      }
      this.audio.playVictory();
      this.refreshHud();
      this.hud.renderLevelGrid(CAMPAIGN_LEVELS, this.currentLevelIdx, this.progressMap);

      const hasNext =
        this.gameMode === 'endless' ||
        this.gameMode === 'custom' ||
        this.currentLevelIdx < CAMPAIGN_LEVELS.length - 1;
      const nextLabel =
        this.gameMode === 'endless'
          ? `Wave ${this.endlessWave + 1} →`
          : this.gameMode === 'custom'
            ? 'Edit in Builder'
            : 'Next Level →';

      this.hud.showResult(true, this.level.name, this.score, stars, unusedBirds, hasNext, nextLabel);
      return;
    }

    if (this.currentBirdIdx >= this.level.birds.length) {
      this.phase = 'defeat';
      this.hud.showResult(false, this.level.name, this.score, 0, 0, false);
      return;
    }

    this.phase = 'idle';
    this.cameraDirector?.snapBehindSlingshot();
    this.loadNextBirdInSlingshot();
    this.hud.showBanner('HOLD RIGHT-CLICK TO AIM NEXT BIRD', 1600);
  }

  private loadProgress(): Record<number, LevelProgress> {
    try {
      const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) as Record<number, LevelProgress>;
    } catch {
      return {};
    }
  }

  private saveLevelProgress(levelId: number, stars: number, score: number): void {
    const prev = this.progressMap[levelId] ?? { stars: 0, bestScore: 0 };
    this.progressMap[levelId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
    };
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(this.progressMap));
    } catch {
      // Ignore storage quota / private-mode restrictions
    }
  }

  private loadBestEndlessWave(): number {
    try {
      const raw = window.localStorage.getItem(ENDLESS_BEST_KEY);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  private saveBestEndlessWave(wave: number): void {
    if (wave <= this.bestEndlessWave) return;
    this.bestEndlessWave = wave;
    this.hud.setEndlessBestWave(wave);
    try {
      window.localStorage.setItem(ENDLESS_BEST_KEY, String(wave));
    } catch {
      // Ignore storage errors
    }
  }

  private countAlivePigs(): number {
    let n = 0;
    for (const p of this.pigs.values()) if (p.alive) n++;
    return n;
  }

  private refreshHud(): void {
    const badge =
      this.gameMode === 'endless'
        ? `WAVE ${this.endlessWave}`
        : this.gameMode === 'custom'
          ? 'CUSTOM'
          : `LEVEL ${this.level.id}`;
    this.hud.setLevelInfo(
      badge,
      this.level.name,
      this.score,
      this.countAlivePigs(),
      this.level.pigs.length,
    );
  }

  private readonly loop = (nowMs: number): void => {
    this.animFrameId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(PHYSICS_CONFIG.MAX_FRAME_DT, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;

    if (this.builder.isActive()) {
      this.environment.update(rawDt);
      this.builder.update(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const timeScale = this.slowMoTimer > 0 ? 0.35 : 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    }
    const simDt = rawDt * timeScale;

    this.levelElapsed += simDt;
    this.input.update(rawDt);
    this.environment.update(rawDt);
    this.slingshot?.update(rawDt);
    this.aimAssist.update(rawDt);
    this.vfx.update(simDt);

    if (this.phase === 'intro' && this.cameraDirector?.isIntroDone()) {
      this.phase = 'idle';
    }

    if (this.phase === 'idle' || this.phase === 'intro') {
      this.slingshot?.setIdlePose(this.levelElapsed);
    }

    // Update active Purple Vortex gravity wells
    if (this.physics && this.activeVortices.length > 0) {
      for (let i = this.activeVortices.length - 1; i >= 0; i--) {
        const v = this.activeVortices[i];
        v.remaining -= simDt;
        this.physics.applyRadialPull(v.origin, v.radius, 34, simDt);
        if (v.remaining <= 0) {
          this.activeVortices.splice(i, 1);
          // Violent outward cosmic fling at the end of the vortex!
          this.triggerExplosion(v.origin, v.radius * 0.9, 26, 95, 0xa855f7);
        }
      }
    }

    // Fixed 60Hz Rapier3D physics accumulator
    if (this.physics) {
      this.physicsAccumulator += simDt;
      let steps = 0;
      while (this.physicsAccumulator >= PHYSICS_CONFIG.FIXED_DT && steps < 4) {
        this.physics.step((ev) => this.handleCollision(ev));
        this.physicsAccumulator -= PHYSICS_CONFIG.FIXED_DT;
        steps++;
      }
      this.syncMeshesFromPhysics(rawDt);
      this.updateFlightAndSettle(rawDt);
    }

    const primaryBird = this.activeBirds.find((b) => b.isPrimary) ?? null;
    const birdPos = primaryBird ? primaryBird.body.translation() : null;
    const birdVel = primaryBird ? primaryBird.body.linvel() : null;
    const aimState = this.input.getAimState();
    this.cameraDirector?.update(rawDt, this.phase, aimState.power, aimState.yaw, birdPos, birdVel);

    if (this.phase === 'flying' && primaryBird && !primaryBird.hasCollided && birdVel) {
      const speed = Math.hypot(birdVel.x, birdVel.y, birdVel.z);
      this.audio.updateFlightWind(speed, true);
    } else {
      this.audio.updateFlightWind(0, false);
    }

    this.renderer.render(this.scene, this.camera);
    this.radar.render(this.buildRadarSnapshot(birdPos, aimState), rawDt);
  };

  private syncMeshesFromPhysics(dt: number): void {
    const aimHit = this.phase === 'aiming' ? this.aimAssist.getLastHitPoint() : null;

    for (const block of this.blocks.values()) {
      if (!block.alive) continue;
      const t = block.body.translation();
      const r = block.body.rotation();
      block.mesh.position.set(t.x, t.y, t.z);
      block.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      if (t.y < PHYSICS_CONFIG.ISLAND_FALL_Y) {
        block.alive = false;
        this.scene.remove(block.mesh);
        this.physics?.removeBody(block.body, block.collider);
      }
    }

    for (const pig of this.pigs.values()) {
      if (!pig.alive) continue;
      const t = pig.body.translation();
      const r = pig.body.rotation();
      pig.mesh.position.set(t.x, t.y, t.z);
      pig.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      // Reactive nervous squash/jiggle when aim bullseye hovers near this pig!
      pig.wobblePhase += dt * 4.5;
      let scared = false;
      if (aimHit) {
        const dist = Math.hypot(t.x - aimHit.x, t.y - aimHit.y, t.z - aimHit.z);
        scared = dist < 4.5;
      }
      if (scared) {
        const jitter = Math.sin(pig.wobblePhase * 5.0) * 0.08;
        pig.mesh.scale.set(1 + jitter, 1 - jitter, 1 + jitter);
      } else {
        const breathe = Math.sin(pig.wobblePhase) * 0.025;
        pig.mesh.scale.set(1 + breathe, 1 - breathe, 1 + breathe);
      }

      if (pig.dizzyGroup.visible) {
        pig.dizzyGroup.rotation.y += dt * 4.5;
      }

      if (t.y < PHYSICS_CONFIG.ISLAND_FALL_Y + 2.5) {
        this.killPig(pig);
      }
    }

    // Occasional cheeky idle pig oink while aiming/idle
    if (this.phase === 'idle' || this.phase === 'aiming') {
      this.oinkTimer -= dt;
      if (this.oinkTimer <= 0) {
        this.oinkTimer = 4.5 + Math.random() * 4.0;
        const living = [...this.pigs.values()].filter((p) => p.alive);
        if (living.length > 0) {
          const pick = living[Math.floor(Math.random() * living.length)];
          this.audio.playPigOink(pick.body.translation().x);
        }
      }
    }

    // Sync Rolling Boulders
    for (const bo of this.boulders.values()) {
      if (!bo.alive) continue;
      const t = bo.body.translation();
      const r = bo.body.rotation();
      bo.mesh.position.set(t.x, t.y, t.z);
      bo.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (t.y < PHYSICS_CONFIG.ISLAND_FALL_Y) {
        bo.alive = false;
        this.scene.remove(bo.mesh);
        this.physics?.removeBody(bo.body, bo.collider);
      }
    }

    // Animate Spring Bounce Pads
    for (const sp of this.springs.values()) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      if (sp.bounceAnim > 0) {
        sp.bounceAnim = Math.max(0, sp.bounceAnim - dt * 2.8);
        const s = 1 + Math.sin(sp.bounceAnim * Math.PI * 3) * sp.bounceAnim * 0.35;
        sp.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else {
        sp.mesh.scale.setScalar(1);
      }
    }

    for (const bird of [...this.activeBirds]) {
      bird.age += dt;
      if (bird.hasCollided) bird.postImpactAge += dt;
      const t = bird.body.translation();
      const r = bird.body.rotation();
      bird.mesh.position.set(t.x, t.y, t.z);
      bird.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      // Classic Angry Birds spaced white puff trail while flying!
      if (!bird.hasCollided && !bird.isEgg) {
        bird.puffAccumulator += dt;
        if (bird.puffAccumulator >= 0.055) {
          bird.puffAccumulator = 0;
          const puffColor = bird.type === 'purple' ? 0xc4b5fd : 0xffffff;
          this.vfx.spawnFlightPuff({ x: t.x, y: t.y, z: t.z }, puffColor, 0.14);
        }
      }

      // Black Boomer auto-fuse ticking + flashing scale pulse
      if (bird.fuseTimer !== undefined && !bird.powerUsed) {
        bird.fuseTimer -= dt;
        const flash = 1 + Math.sin(bird.age * 28) * 0.16;
        bird.mesh.scale.setScalar(flash);
        if (bird.fuseTimer <= 0) {
          this.activateBirdPower(bird);
        }
      }
    }
  }

  private updateFlightAndSettle(dt: number): void {
    const hasPendingFuse = this.activeBirds.some((b) => b.fuseTimer !== undefined && !b.powerUsed);
    if (this.activeVortices.length > 0 || hasPendingFuse) {
      return;
    }

    if (this.phase === 'flying') {
      const primary = this.activeBirds.find((b) => b.isPrimary);
      if (!primary) return;
      const pos = primary.body.translation();
      if (primary.age > 5.0 || pos.y < PHYSICS_CONFIG.ISLAND_FALL_Y) {
        this.phase = 'settling';
        this.settleTimer = 0;
      }
    } else if (this.phase === 'impact') {
      this.settleTimer += dt;
      if (this.settleTimer > 0.75) {
        this.phase = 'settling';
      }
    } else if (this.phase === 'settling') {
      this.settleTimer += dt;
      const allPigsGone = this.countAlivePigs() === 0;
      const settled = this.physics?.areFortressBodiesSettled(0.25) ?? true;
      if ((allPigsGone && this.settleTimer > 1.3) || (settled && this.settleTimer > 1.6) || this.settleTimer > 4.2) {
        this.advanceToNextTurn();
      }
    }
  }

  private buildRadarSnapshot(birdPos: Vec3 | null, aimState: AimState): RadarSnapshot {
    const blocks: RadarSnapshot['blocks'] = [];
    for (const b of this.blocks.values()) {
      if (!b.alive) continue;
      const t = b.body.translation();
      blocks.push({
        x: t.x,
        z: t.z,
        w: b.size.x,
        d: b.size.z,
        material: b.material,
        alive: true,
      });
    }

    const pigs: RadarSnapshot['pigs'] = [];
    for (const p of this.pigs.values()) {
      if (!p.alive) continue;
      const t = p.body.translation();
      pigs.push({ x: t.x, z: t.z, tier: p.tier, alive: true });
    }

    const boulders: RadarSnapshot['boulders'] = [];
    for (const bo of this.boulders.values()) {
      if (!bo.alive) continue;
      const t = bo.body.translation();
      boulders.push({ x: t.x, z: t.z, r: bo.radius });
    }

    const springs: RadarSnapshot['springs'] = [];
    for (const sp of this.springs.values()) {
      springs.push({ x: sp.position.x, z: sp.position.z });
    }

    return {
      fortressCenter: this.level.fortressCenter,
      slingshotPos: this.level.slingshotPos,
      blocks,
      pigs,
      boulders,
      springs,
      aimHit: this.aimAssist.getLastHitPoint(),
      activeBirdPos: birdPos,
      aimYaw: aimState.yaw,
      isAiming: this.phase === 'aiming',
    };
  }

  private readonly onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.cleanupLevel();
    this.aimAssist.dispose(this.scene);
    this.vfx.dispose(this.scene);
    this.renderer.dispose();
  }
}
