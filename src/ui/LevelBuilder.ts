import * as THREE from 'three';
import type {
  BiomeTheme,
  BirdType,
  BlockBlueprint,
  BlockMaterialType,
  BoulderBlueprint,
  LevelBlueprint,
  PigBlueprint,
  PigTier,
  SpringPadBlueprint,
  Vec3,
} from '../core/types';
import { createBlockMesh } from '../entities/Block';
import { createPigVisual } from '../entities/Pig';
import { createBoulderVisual, createSpringPadVisual } from '../entities/Props';
import type { AssetManager } from '../assets/AssetManager';

export type BuilderPieceKind =
  | 'wood_pillar'
  | 'wood_beam'
  | 'glass_pillar'
  | 'glass_slab'
  | 'stone_wall'
  | 'tnt'
  | 'pig_grunt'
  | 'pig_helmet'
  | 'pig_king'
  | 'boulder'
  | 'spring';

interface PieceSpec {
  label: string;
  category: 'block' | 'pig' | 'boulder' | 'spring';
  material?: BlockMaterialType;
  tier?: PigTier;
  size: Vec3;
  radius?: number;
}

export const BUILDER_PIECES: Record<BuilderPieceKind, PieceSpec> = {
  wood_pillar: { label: 'Wood Pillar', category: 'block', material: 'wood', size: { x: 0.6, y: 2.4, z: 0.6 } },
  wood_beam: { label: 'Wood Beam', category: 'block', material: 'wood', size: { x: 3.2, y: 0.36, z: 1.8 } },
  glass_pillar: { label: 'Glass Pillar', category: 'block', material: 'glass', size: { x: 0.5, y: 2.0, z: 0.5 } },
  glass_slab: { label: 'Glass Roof', category: 'block', material: 'glass', size: { x: 3.0, y: 0.34, z: 1.8 } },
  stone_wall: { label: 'Stone Wall', category: 'block', material: 'stone', size: { x: 2.4, y: 2.4, z: 0.7 } },
  tnt: { label: 'TNT Crate', category: 'block', material: 'tnt', size: { x: 1.0, y: 1.0, z: 1.0 } },
  pig_grunt: { label: 'Grunt Pig', category: 'pig', tier: 'grunt', size: { x: 0.92, y: 0.92, z: 0.92 }, radius: 0.46 },
  pig_helmet: { label: 'Helmet Pig', category: 'pig', tier: 'helmet', size: { x: 0.96, y: 0.96, z: 0.96 }, radius: 0.48 },
  pig_king: { label: 'King Pig', category: 'pig', tier: 'king', size: { x: 1.36, y: 1.36, z: 1.36 }, radius: 0.68 },
  boulder: { label: 'Boulder', category: 'boulder', size: { x: 1.8, y: 1.8, z: 1.8 }, radius: 0.9 },
  spring: { label: 'Spring Pad', category: 'spring', size: { x: 2.7, y: 0.5, z: 2.7 } },
};

interface PlacedEntry {
  id: string;
  kind: BuilderPieceKind;
  position: Vec3;
  rotationY: number;
  mesh: THREE.Object3D;
}

export interface LevelBuilderCallbacks {
  onBiomeChange: (biome: BiomeTheme) => void;
  onPlayTest: (blueprint: LevelBlueprint) => void;
  onExit: () => void;
  onNotify: (msg: string) => void;
}

const CUSTOM_LEVEL_STORAGE_KEY = 'slingshot3d_custom_level_v1';

/**
 * Interactive In-Game 3D Fortress Level Builder:
 * - Left-Click on fortress pad or atop existing blocks to snap-place pieces
 * - Right-Click a placed piece to delete it
 * - Q / E rotates piece 90 degrees
 * - Play Test immediately spawns your custom 3D fortress in Rapier3D!
 */
export class LevelBuilder {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly canvas: HTMLCanvasElement;
  private readonly assets: AssetManager;
  private readonly cb: LevelBuilderCallbacks;

  private readonly group = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly padPlaneMesh: THREE.Mesh;
  private readonly gridHelper: THREE.GridHelper;
  private ghostMesh: THREE.Object3D | null = null;

  private active = false;
  private selectedKind: BuilderPieceKind = 'wood_pillar';
  private rotationY = 0;
  private biome: BiomeTheme = 'meadow';
  private birds: BirdType[] = ['red', 'yellow', 'blue', 'black', 'white', 'purple'];
  private entries: PlacedEntry[] = [];
  private seq = 0;

  // Architect orbit camera state
  private orbitAzimuth = 0.35;
  private orbitPolar = 0.62;
  private orbitRadius = 21.5;
  private isOrbiting = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private hoverPoint: Vec3 | null = null;

  private readonly dockEl = document.getElementById('builder-dock')!;
  private readonly paletteEl = document.getElementById('builder-palette')!;
  private readonly countEl = document.getElementById('builder-count')!;

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    assets: AssetManager,
    cb: LevelBuilderCallbacks,
  ) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.assets = assets;
    this.cb = cb;

    // Invisible placement plane matching fortress pad (Y = 0, centered at Z = -10.5)
    this.padPlaneMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.padPlaneMesh.rotation.x = -Math.PI / 2;
    this.padPlaneMesh.position.set(0, 0, -10.0);
    this.group.add(this.padPlaneMesh);

    this.gridHelper = new THREE.GridHelper(16, 32, 0x38bdf8, 0x1e3a5f);
    this.gridHelper.position.set(0, 0.09, -10.5);
    this.group.add(this.gridHelper);

    this.group.visible = false;
    this.scene.add(this.group);

    this.setupUi();
    this.rebuildGhost();
  }

  public isActive(): boolean {
    return this.active;
  }

  public open(initialBlueprint?: LevelBlueprint): void {
    this.active = true;
    this.group.visible = true;
    this.dockEl.classList.remove('hidden');

    if (initialBlueprint && this.entries.length === 0) {
      this.importBlueprint(initialBlueprint);
    } else if (this.entries.length === 0) {
      const saved = LevelBuilder.loadSavedBlueprint();
      if (saved) {
        this.importBlueprint(saved);
      } else {
        this.seedStarterHut();
      }
    }

    this.cb.onBiomeChange(this.biome);
    this.updateCountLabel();
    this.bindEvents();
  }

  public close(): void {
    if (!this.active) return;
    this.active = false;
    this.group.visible = false;
    this.dockEl.classList.add('hidden');
    this.unbindEvents();
  }

  public update(dt: number): void {
    if (!this.active) return;
    const center = new THREE.Vector3(0, 2.2, -10.5);
    const horiz = Math.cos(this.orbitPolar) * this.orbitRadius;
    const targetPos = new THREE.Vector3(
      center.x + Math.sin(this.orbitAzimuth) * horiz,
      center.y + Math.sin(this.orbitPolar) * this.orbitRadius,
      center.z + Math.cos(this.orbitAzimuth) * horiz,
    );
    const alpha = 1 - Math.exp(-10 * dt);
    this.camera.position.lerp(targetPos, alpha);
    this.camera.lookAt(center);
  }

  private setupUi(): void {
    this.paletteEl.innerHTML = '';
    (Object.keys(BUILDER_PIECES) as BuilderPieceKind[]).forEach((kind) => {
      const spec = BUILDER_PIECES[kind];
      const btn = document.createElement('button');
      btn.className = 'builder-chip';
      btn.dataset.kind = kind;
      btn.textContent = spec.label;
      if (kind === this.selectedKind) btn.classList.add('selected');
      btn.addEventListener('click', () => {
        this.selectedKind = kind;
        this.paletteEl.querySelectorAll('.builder-chip').forEach((el) => {
          el.classList.toggle('selected', (el as HTMLElement).dataset.kind === kind);
        });
        this.rebuildGhost();
      });
      this.paletteEl.appendChild(btn);
    });

    document.querySelectorAll<HTMLButtonElement>('.builder-biome-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = btn.dataset.biome as BiomeTheme;
        this.biome = b;
        document.querySelectorAll('.builder-biome-btn').forEach((x) => {
          x.classList.toggle('selected', (x as HTMLElement).dataset.biome === b);
        });
        this.cb.onBiomeChange(b);
      });
    });

    document.getElementById('btn-builder-rotate')!.addEventListener('click', () => {
      this.rotationY = (this.rotationY + Math.PI / 2) % (Math.PI * 2);
      if (this.ghostMesh) this.ghostMesh.rotation.y = this.rotationY;
    });

    document.getElementById('btn-builder-clear')!.addEventListener('click', () => {
      this.clearAll();
      this.cb.onNotify('FORTRESS CLEARED');
    });

    document.getElementById('btn-builder-copy')!.addEventListener('click', () => {
      const bp = this.exportBlueprint();
      if (!bp) return;
      LevelBuilder.saveBlueprint(bp);
      void navigator.clipboard?.writeText(JSON.stringify(bp, null, 2));
      this.cb.onNotify('SAVED & COPIED LEVEL JSON!');
    });

    document.getElementById('btn-builder-play')!.addEventListener('click', () => {
      const bp = this.exportBlueprint();
      if (!bp) return;
      LevelBuilder.saveBlueprint(bp);
      this.close();
      this.cb.onPlayTest(bp);
    });

    document.getElementById('btn-builder-exit')!.addEventListener('click', () => {
      this.close();
      this.cb.onExit();
    });
  }

  private seedStarterHut(): void {
    this.placeEntry('wood_pillar', { x: -1.5, y: 1.2, z: -10.5 }, 0);
    this.placeEntry('wood_pillar', { x: 1.5, y: 1.2, z: -10.5 }, 0);
    this.placeEntry('wood_beam', { x: 0, y: 2.58, z: -10.5 }, 0);
    this.placeEntry('tnt', { x: 0, y: 0.5, z: -10.5 }, 0);
    this.placeEntry('pig_king', { x: 0, y: 2.76 + 0.68, z: -10.5 }, 0);
  }

  private rebuildGhost(): void {
    if (this.ghostMesh) {
      this.group.remove(this.ghostMesh);
    }
    const spec = BUILDER_PIECES[this.selectedKind];
    const ghost = this.createPreviewMesh(this.selectedKind, spec);
    ghost.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const clonedMat = (child.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        clonedMat.transparent = true;
        clonedMat.opacity = 0.55;
        child.material = clonedMat;
        child.castShadow = false;
      }
    });
    ghost.rotation.y = this.rotationY;
    ghost.visible = false;
    this.ghostMesh = ghost;
    this.group.add(ghost);
  }

  private createPreviewMesh(_kind: BuilderPieceKind, spec: PieceSpec): THREE.Object3D {
    if (spec.category === 'block' && spec.material) {
      return createBlockMesh(spec.material, spec.size).mesh;
    }
    if (spec.category === 'pig' && spec.tier) {
      return createPigVisual(spec.tier, this.assets).group;
    }
    if (spec.category === 'boulder') {
      return createBoulderVisual(spec.radius ?? 0.9, this.assets);
    }
    return createSpringPadVisual();
  }

  private placeEntry(kind: BuilderPieceKind, pos: Vec3, rotY: number): void {
    const spec = BUILDER_PIECES[kind];
    const mesh = this.createPreviewMesh(kind, spec);
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.rotation.y = rotY;
    const id = `cust_${++this.seq}`;
    mesh.userData.builderId = id;
    mesh.traverse((child) => {
      child.userData.builderId = id;
    });
    this.group.add(mesh);
    this.entries.push({ id, kind, position: { ...pos }, rotationY: rotY, mesh });
    this.updateCountLabel();
  }

  private removeEntryById(id: string): void {
    const idx = this.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const [removed] = this.entries.splice(idx, 1);
    this.group.remove(removed.mesh);
    this.updateCountLabel();
  }

  private clearAll(): void {
    for (const e of this.entries) {
      this.group.remove(e.mesh);
    }
    this.entries = [];
    this.updateCountLabel();
  }

  private updateCountLabel(): void {
    const pigCount = this.entries.filter((e) => BUILDER_PIECES[e.kind].category === 'pig').length;
    this.countEl.textContent = `${this.entries.length} pieces · ${pigCount} pig${pigCount === 1 ? '' : 's'}`;
  }

  private computePlacementFromPointer(clientX: number, clientY: number): Vec3 | null {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    const targets: THREE.Object3D[] = [
      this.padPlaneMesh,
      ...this.entries.filter((e) => BUILDER_PIECES[e.kind].category === 'block').map((e) => e.mesh),
    ];
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const spec = BUILDER_PIECES[this.selectedKind];
    const snap = (v: number): number => Math.round(v * 2) / 2;
    const x = Math.max(-7.5, Math.min(7.5, snap(hit.point.x)));
    const z = Math.max(-16.5, Math.min(-2.5, snap(hit.point.z)));

    let baseY = 0;
    if (hit.object !== this.padPlaneMesh) {
      const box = new THREE.Box3().setFromObject(hit.object);
      baseY = Math.max(0, box.max.y);
    }

    const halfH = spec.category === 'spring' ? 0 : spec.size.y * 0.5;
    return { x, y: Number((baseY + halfH).toFixed(3)), z };
  }

  public exportBlueprint(): LevelBlueprint | null {
    const blocks: BlockBlueprint[] = [];
    const pigs: PigBlueprint[] = [];
    const boulders: BoulderBlueprint[] = [];
    const springs: SpringPadBlueprint[] = [];

    for (const e of this.entries) {
      const spec = BUILDER_PIECES[e.kind];
      if (spec.category === 'block' && spec.material) {
        blocks.push({
          id: e.id,
          material: spec.material,
          position: { ...e.position },
          size: { ...spec.size },
          rotationY: e.rotationY,
        });
      } else if (spec.category === 'pig' && spec.tier) {
        pigs.push({
          id: e.id,
          tier: spec.tier,
          position: { ...e.position },
        });
      } else if (spec.category === 'boulder') {
        boulders.push({
          id: e.id,
          position: { ...e.position },
          radius: spec.radius ?? 0.9,
        });
      } else if (spec.category === 'spring') {
        springs.push({
          id: e.id,
          position: { ...e.position },
          bounceVelocity: { x: 0, y: 14.8, z: -6.8 },
        });
      }
    }

    if (pigs.length === 0) {
      this.cb.onNotify('PLACE AT LEAST 1 PIG TO PLAY TEST!');
      return null;
    }

    return {
      id: 99,
      name: 'Custom Fortress',
      biome: this.biome,
      birds: [...this.birds],
      slingshotPos: { x: 0, y: 0, z: 14 },
      fortressCenter: { x: 0, y: 0, z: -10.5 },
      starThresholds: [pigs.length * 4000, pigs.length * 6000, pigs.length * 8000],
      blocks,
      pigs,
      boulders,
      springs,
    };
  }

  private importBlueprint(bp: LevelBlueprint): void {
    this.clearAll();
    this.biome = bp.biome;
    for (const b of bp.blocks) {
      const kind: BuilderPieceKind =
        b.material === 'tnt'
          ? 'tnt'
          : b.material === 'stone'
            ? 'stone_wall'
            : b.material === 'glass'
              ? b.size.y > 1 ? 'glass_pillar' : 'glass_slab'
              : b.size.y > 1 ? 'wood_pillar' : 'wood_beam';
      this.placeEntry(kind, b.position, b.rotationY ?? 0);
    }
    for (const p of bp.pigs) {
      const kind: BuilderPieceKind =
        p.tier === 'king' ? 'pig_king' : p.tier === 'helmet' ? 'pig_helmet' : 'pig_grunt';
      this.placeEntry(kind, p.position, 0);
    }
    for (const bo of bp.boulders ?? []) {
      this.placeEntry('boulder', bo.position, 0);
    }
    for (const sp of bp.springs ?? []) {
      this.placeEntry('spring', sp.position, 0);
    }
  }

  public static saveBlueprint(bp: LevelBlueprint): void {
    try {
      window.localStorage.setItem(CUSTOM_LEVEL_STORAGE_KEY, JSON.stringify(bp));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  public static loadSavedBlueprint(): LevelBlueprint | null {
    try {
      const raw = window.localStorage.getItem(CUSTOM_LEVEL_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as LevelBlueprint;
    } catch {
      return null;
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (!this.active) return;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;

    if (e.button === 0) {
      const pos = this.computePlacementFromPointer(e.clientX, e.clientY);
      if (pos) {
        this.placeEntry(this.selectedKind, pos, this.rotationY);
      }
      return;
    }

    if (e.button === 2) {
      // Right-click placed object deletes it; dragging empty space orbits camera
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.entries.map((x) => x.mesh),
        true,
      );
      if (hits.length > 0 && hits[0].object.userData.builderId) {
        this.removeEntryById(hits[0].object.userData.builderId as string);
      } else {
        this.isOrbiting = true;
      }
    }
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.active) return;
    if (this.isOrbiting) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.orbitAzimuth -= dx * 0.007;
      this.orbitPolar = Math.min(1.25, Math.max(0.22, this.orbitPolar + dy * 0.006));
      return;
    }

    this.hoverPoint = this.computePlacementFromPointer(e.clientX, e.clientY);
    if (this.ghostMesh) {
      if (this.hoverPoint) {
        this.ghostMesh.visible = true;
        this.ghostMesh.position.set(this.hoverPoint.x, this.hoverPoint.y, this.hoverPoint.z);
        this.ghostMesh.rotation.y = this.rotationY;
      } else {
        this.ghostMesh.visible = false;
      }
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.isOrbiting = false;
    }
  };

  private readonly onWheel = (e: WheelEvent): void => {
    if (!this.active) return;
    e.preventDefault();
    this.orbitRadius = Math.max(12, Math.min(34, this.orbitRadius + Math.sign(e.deltaY) * 1.6));
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.active) return;
    if (e.code === 'KeyQ' || e.code === 'KeyE') {
      this.rotationY = (this.rotationY + (e.code === 'KeyE' ? Math.PI / 2 : -Math.PI / 2)) % (Math.PI * 2);
      if (this.ghostMesh) this.ghostMesh.rotation.y = this.rotationY;
    } else if (e.code === 'Escape') {
      this.close();
      this.cb.onExit();
    }
  };
}
