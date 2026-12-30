import * as THREE from 'three';
import type { GamePhase, Vec3 } from '../core/types';

/**
 * 5-Phase Cinematic Camera Director:
 * 1. Intro Flyover (2.4s drone orbit around the 3D fortress)
 * 2. Aiming View (centered directly behind the slingshot Y-fork looking downrange)
 * 3. Free Scout Orbit (idle LMB+Drag around fortress)
 * 4. Flight Chase Cam (smoothly follows launched bird)
 * 5. Impact / Settling Diorama View (3/4 elevated angle + impact shake)
 */
export class CameraDirector {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly slingshotPos: THREE.Vector3;
  private readonly fortressCenter: THREE.Vector3;

  private readonly aimCamPos: THREE.Vector3;
  private readonly aimLookTarget: THREE.Vector3;

  private readonly currentPos = new THREE.Vector3();
  private readonly currentLook = new THREE.Vector3();
  private readonly targetPos = new THREE.Vector3();
  private readonly targetLook = new THREE.Vector3();

  private introElapsed = 0;
  private readonly introDuration = 2.4;

  // Scout orbit coordinates around fortressCenter
  private scoutActive = false;
  private scoutAzimuth = 0;
  private scoutPolar = 0.42;
  private scoutRadius = 21;

  private shakeIntensity = 0;
  private baseFov = 54;

  constructor(camera: THREE.PerspectiveCamera, slingshotPos: Vec3, fortressCenter: Vec3) {
    this.camera = camera;
    this.slingshotPos = new THREE.Vector3(slingshotPos.x, slingshotPos.y, slingshotPos.z);
    this.fortressCenter = new THREE.Vector3(fortressCenter.x, fortressCenter.y, fortressCenter.z);

    // Directly behind & slightly above the centered foreground Y-fork (matches sketch!)
    this.aimCamPos = new THREE.Vector3(
      this.slingshotPos.x,
      this.slingshotPos.y + 4.35,
      this.slingshotPos.z + 5.1,
    );
    this.aimLookTarget = new THREE.Vector3(
      this.fortressCenter.x,
      this.fortressCenter.y + 2.6,
      this.fortressCenter.z,
    );

    this.currentPos.copy(this.aimCamPos);
    this.currentLook.copy(this.aimLookTarget);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  public startIntro(): void {
    this.introElapsed = 0;
    this.scoutActive = false;
    this.shakeIntensity = 0;
  }

  public isIntroDone(): boolean {
    return this.introElapsed >= this.introDuration;
  }

  public skipIntro(): void {
    this.introElapsed = this.introDuration;
  }

  public snapBehindSlingshot(): void {
    this.scoutActive = false;
  }

  public applyScoutDrag(dx: number, dy: number): void {
    if (!this.scoutActive) {
      this.scoutActive = true;
      this.scoutAzimuth = 0;
      this.scoutPolar = 0.45;
    }
    this.scoutAzimuth -= dx * 0.0065;
    this.scoutPolar = Math.min(1.18, Math.max(0.18, this.scoutPolar + dy * 0.005));
  }

  public addShake(intensity: number): void {
    this.shakeIntensity = Math.min(1.0, Math.max(this.shakeIntensity, intensity));
  }

  public update(
    dt: number,
    phase: GamePhase,
    aimPower: number,
    aimYaw: number,
    birdPos: Vec3 | null,
    birdVel: Vec3 | null,
  ): void {
    let desiredFov = this.baseFov;
    let lerpSpeed = 6.0;

    if (phase === 'intro') {
      this.introElapsed = Math.min(this.introDuration, this.introElapsed + dt);
      const t = this.introElapsed / this.introDuration;
      if (t < 0.72) {
        const u = t / 0.72;
        const angle = -0.85 + u * 1.7;
        const r = 18.5;
        this.targetPos.set(
          this.fortressCenter.x + Math.sin(angle) * r,
          this.fortressCenter.y + 8.5 - u * 1.5,
          this.fortressCenter.z + Math.cos(angle) * r,
        );
        this.targetLook.set(this.fortressCenter.x, 2.8, this.fortressCenter.z);
        lerpSpeed = 4.5;
      } else {
        this.targetPos.copy(this.aimCamPos);
        this.targetLook.copy(this.aimLookTarget);
        lerpSpeed = 5.5;
      }
    } else if (phase === 'idle') {
      if (this.scoutActive) {
        const horiz = Math.cos(this.scoutPolar) * this.scoutRadius;
        this.targetPos.set(
          this.fortressCenter.x + Math.sin(this.scoutAzimuth) * horiz,
          this.fortressCenter.y + Math.sin(this.scoutPolar) * this.scoutRadius + 1.5,
          this.fortressCenter.z + Math.cos(this.scoutAzimuth) * horiz,
        );
        this.targetLook.set(this.fortressCenter.x, 2.4, this.fortressCenter.z);
        lerpSpeed = 8.0;
      } else {
        this.targetPos.copy(this.aimCamPos);
        this.targetLook.copy(this.aimLookTarget);
        lerpSpeed = 6.5;
      }
    } else if (phase === 'aiming') {
      this.scoutActive = false;
      // Pull camera back subtly & widen FOV slightly as rubber band nears max tension
      const pullBack = (aimPower - 0.5) * 0.9;
      this.targetPos.set(
        this.aimCamPos.x - aimYaw * 0.8,
        this.aimCamPos.y + 0.15,
        this.aimCamPos.z + pullBack,
      );
      this.targetLook.set(
        this.fortressCenter.x + Math.sin(aimYaw) * 8.5,
        this.aimLookTarget.y,
        this.fortressCenter.z,
      );
      desiredFov = this.baseFov + aimPower * 5.0;
      lerpSpeed = 9.0;

      // Subtle high-tension tremor above 85% pull
      if (aimPower > 0.85) {
        const tremor = (aimPower - 0.85) * 0.16;
        this.targetPos.x += (Math.random() - 0.5) * tremor;
        this.targetPos.y += (Math.random() - 0.5) * tremor;
      }
    } else if (phase === 'flying' && birdPos) {
      const vx = birdVel?.x ?? 0;
      const vz = birdVel?.z ?? -15;
      const horizSpeed = Math.hypot(vx, vz) || 1;
      const backX = -(vx / horizSpeed) * 6.8;
      const backZ = -(vz / horizSpeed) * 6.8;

      this.targetPos.set(
        birdPos.x + backX * 0.85 + 2.0,
        Math.max(3.2, birdPos.y + 2.8),
        birdPos.z + Math.max(4.5, backZ),
      );
      this.targetLook.set(
        birdPos.x * 0.65 + this.fortressCenter.x * 0.35,
        Math.max(1.8, birdPos.y * 0.55 + 1.4),
        Math.min(birdPos.z - 4.0, this.fortressCenter.z + 2.0),
      );
      desiredFov = this.baseFov + 4.0;
      lerpSpeed = 5.5;
    } else {
      // Impact / Settling / Victory / Defeat: dramatic 3/4 elevated diorama angle
      this.targetPos.set(
        this.fortressCenter.x + 12.5,
        this.fortressCenter.y + 10.5,
        this.fortressCenter.z + 15.5,
      );
      this.targetLook.set(this.fortressCenter.x, 2.3, this.fortressCenter.z);
      lerpSpeed = 3.6;
    }

    const alpha = 1 - Math.exp(-lerpSpeed * dt);
    this.currentPos.lerp(this.targetPos, alpha);
    this.currentLook.lerp(this.targetLook, alpha);

    // Apply decaying screen shake
    const finalPos = this.currentPos.clone();
    if (this.shakeIntensity > 0.005) {
      finalPos.x += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      finalPos.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      this.shakeIntensity *= Math.exp(-8.5 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.copy(finalPos);
    this.camera.lookAt(this.currentLook);

    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov += (desiredFov - this.camera.fov) * (1 - Math.exp(-7 * dt));
      this.camera.updateProjectionMatrix();
    }
  }
}
