import * as THREE from 'three';
import type { AimState, BirdType, Vec3 } from '../core/types';
import { computePouchPosition } from '../aim/ballistics';
import { createBirdVisual } from './Bird';
import type { AssetManager } from '../assets/AssetManager';

/**
 * Centered foreground 3D wooden Y-fork slingshot with dynamic twin elastic
 * rubber bands, leather pouch, and resting/aiming bird preview.
 */
export class Slingshot {
  public readonly group = new THREE.Group();
  public readonly forkCenter: THREE.Vector3;
  private readonly leftTip: THREE.Vector3;
  private readonly rightTip: THREE.Vector3;

  private readonly leftBand: THREE.Mesh;
  private readonly rightBand: THREE.Mesh;
  private readonly pouch: THREE.Mesh;
  private readonly bandMat: THREE.MeshStandardMaterial;

  private loadedBirdMesh: THREE.Group | null = null;
  private currentPouchPos: THREE.Vector3;
  private snapReturnTimer = 0;

  constructor(basePos: Vec3, assets: AssetManager) {
    this.group.position.set(basePos.x, basePos.y, basePos.z);

    this.forkCenter = new THREE.Vector3(basePos.x, basePos.y + 3.05, basePos.z);
    this.leftTip = new THREE.Vector3(basePos.x - 0.72, basePos.y + 3.22, basePos.z);
    this.rightTip = new THREE.Vector3(basePos.x + 0.72, basePos.y + 3.22, basePos.z);
    this.currentPouchPos = this.forkCenter.clone();

    const customFork = assets.getCachedClone('slingshot_fork', 3.4, 'height');
    if (customFork) {
      this.group.add(customFork);
    } else {
      this.buildProceduralFork();
    }

    this.bandMat = new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      roughness: 0.65,
      metalness: 0.05,
    });

    const bandGeo = new THREE.CylinderGeometry(0.065, 0.065, 1, 10);
    this.leftBand = new THREE.Mesh(bandGeo, this.bandMat);
    this.rightBand = new THREE.Mesh(bandGeo, this.bandMat);
    this.leftBand.castShadow = true;
    this.rightBand.castShadow = true;

    const pouchGeo = new THREE.BoxGeometry(0.54, 0.36, 0.14);
    const pouchMat = new THREE.MeshStandardMaterial({
      color: 0x5c361d,
      roughness: 0.85,
    });
    this.pouch = new THREE.Mesh(pouchGeo, pouchMat);
    this.pouch.castShadow = true;

    this.updateBands(this.forkCenter, 0);
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.group);
    scene.add(this.leftBand);
    scene.add(this.rightBand);
    scene.add(this.pouch);
  }

  private buildProceduralFork(): void {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      roughness: 0.86,
    });
    const wrapMat = new THREE.MeshStandardMaterial({
      color: 0xc2905b,
      roughness: 0.9,
    });

    // Main vertical stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.95, 10), woodMat);
    stem.position.y = 1.0;
    stem.castShadow = true;
    stem.receiveShadow = true;
    this.group.add(stem);

    // Curved-feel Y-fork shoulders (matches user's clean U/Y sketch)
    const crossBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 1.12, 6, 10), woodMat);
    crossBase.rotation.z = Math.PI / 2;
    crossBase.position.y = 1.96;
    crossBase.castShadow = true;
    this.group.add(crossBase);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.4, 10), woodMat);
      arm.position.set(side * 0.72, 2.66, 0);
      arm.castShadow = true;
      this.group.add(arm);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10), wrapMat);
      cap.position.set(side * 0.72, 3.22, 0);
      cap.castShadow = true;
      this.group.add(cap);
    }

    // Leather grip wrap around handle
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.45, 10), wrapMat);
    grip.position.y = 1.4;
    this.group.add(grip);
  }

  public loadBird(type: BirdType, assets: AssetManager, scene: THREE.Scene): void {
    this.clearLoadedBird(scene);
    const mesh = createBirdVisual(type, assets);
    mesh.position.copy(this.forkCenter);
    scene.add(mesh);
    this.loadedBirdMesh = mesh;
    this.currentPouchPos.copy(this.forkCenter);
    this.updateBands(this.forkCenter, 0);
  }

  public clearLoadedBird(scene: THREE.Scene): void {
    if (this.loadedBirdMesh) {
      scene.remove(this.loadedBirdMesh);
      this.loadedBirdMesh = null;
    }
  }

  public getLoadedBirdPosition(): Vec3 {
    return {
      x: this.currentPouchPos.x,
      y: this.currentPouchPos.y,
      z: this.currentPouchPos.z,
    };
  }

  public setAimPose(aim: AimState): void {
    const target = computePouchPosition(this.forkCenter, aim);
    this.currentPouchPos.set(target.x, target.y, target.z);
    this.updateBands(this.currentPouchPos, aim.power);

    if (this.loadedBirdMesh) {
      this.loadedBirdMesh.position.copy(this.currentPouchPos);
      // Slight squash & puff when tension rises
      const stretch = 1 + aim.power * 0.12;
      const squash = 1 / Math.sqrt(stretch);
      this.loadedBirdMesh.scale.set(squash, squash, stretch);
      this.loadedBirdMesh.rotation.set(aim.pitch * 0.65, -aim.yaw, 0);
    }
  }

  public setIdlePose(elapsed: number): void {
    if (this.snapReturnTimer > 0) {
      return;
    }
    const bob = Math.sin(elapsed * 3.0) * 0.05;
    this.currentPouchPos.set(this.forkCenter.x, this.forkCenter.y + bob, this.forkCenter.z + 0.18);
    this.updateBands(this.currentPouchPos, 0.08);

    if (this.loadedBirdMesh) {
      this.loadedBirdMesh.position.copy(this.currentPouchPos);
      this.loadedBirdMesh.scale.setScalar(1);
      this.loadedBirdMesh.rotation.set(0, Math.sin(elapsed * 1.4) * 0.15, 0);
    }
  }

  public triggerSnapRelease(): void {
    this.snapReturnTimer = 0.28;
  }

  public update(dt: number): void {
    if (this.snapReturnTimer > 0) {
      this.snapReturnTimer = Math.max(0, this.snapReturnTimer - dt);
      const t = 1 - this.snapReturnTimer / 0.28;
      // Elastic damped overshoot forward through the fork
      const overshootZ = -Math.sin(t * Math.PI * 2.5) * (1 - t) * 0.9;
      const snapPos = new THREE.Vector3(
        this.forkCenter.x,
        this.forkCenter.y,
        this.forkCenter.z + overshootZ,
      );
      this.updateBands(snapPos, 0);
    }
  }

  private updateBands(pouchPos: THREE.Vector3, tension: number): void {
    this.pouch.position.copy(pouchPos);
    this.pouch.lookAt(this.forkCenter.x, this.forkCenter.y, this.forkCenter.z - 8);

    // Subtle color shift toward warm taut rubber at high power
    this.bandMat.color.setHSL(0.06, 0.55 + tension * 0.25, 0.16 + tension * 0.12);

    this.alignCylinder(this.leftBand, this.leftTip, pouchPos, tension);
    this.alignCylinder(this.rightBand, this.rightTip, pouchPos, tension);
  }

  private alignCylinder(
    mesh: THREE.Mesh,
    start: THREE.Vector3,
    end: THREE.Vector3,
    tension: number,
  ): void {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.05, dir.length());
    mesh.position.copy(start).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const radiusScale = Math.max(0.55, 1.05 - tension * 0.42);
    mesh.scale.set(radiusScale, len, radiusScale);
  }

  public dispose(scene: THREE.Scene): void {
    this.clearLoadedBird(scene);
    scene.remove(this.group, this.leftBand, this.rightBand, this.pouch);
  }
}
