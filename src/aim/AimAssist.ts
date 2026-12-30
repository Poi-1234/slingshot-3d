import * as THREE from 'three';
import type { AimState, BlockMaterialType, TrajectoryResult, Vec3 } from '../core/types';
import { computeTrajectoryPoints } from './ballistics';
import type { PhysicsWorld } from '../physics/PhysicsWorld';

const MAX_ARC_DOTS = 44;

/**
 * Renders 3D aim assist:
 * 1. Fading 3D trajectory dots matching Rapier3D physics identically
 * 2. Surface-projected bullseye ring colored by target material (gold/green vs red stone)
 * 3. Faint ghost trail of the previous shot for rapid micro-adjustment
 */
export class AimAssist {
  private readonly group = new THREE.Group();
  private readonly dots: THREE.Mesh[] = [];
  private readonly ghostDots: THREE.Mesh[] = [];
  private readonly bullseyeGroup = new THREE.Group();
  private readonly outerRing: THREE.Mesh;
  private readonly lockRing: THREE.Mesh;
  private readonly innerDot: THREE.Mesh;
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly lockMat: THREE.MeshBasicMaterial;
  private readonly dotMat: THREE.MeshBasicMaterial;

  private lastHitPoint: Vec3 | null = null;
  private pulseTime = 0;

  constructor(scene: THREE.Scene) {
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (let i = 0; i < MAX_ARC_DOTS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(dotGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.dots.push(mesh);
    }

    const ghostGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
    });
    for (let i = 0; i < MAX_ARC_DOTS; i++) {
      const mesh = new THREE.Mesh(ghostGeo, ghostMat);
      mesh.visible = false;
      this.group.add(mesh);
      this.ghostDots.push(mesh);
    }

    // Surface-projected bullseye ring
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthTest: true,
    });
    this.dotMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });

    this.outerRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28), this.ringMat);
    this.lockMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.lockRing = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.9, 28), this.lockMat);
    this.lockRing.visible = false;
    this.innerDot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), this.dotMat);
    this.bullseyeGroup.add(this.outerRing, this.lockRing, this.innerDot);
    this.bullseyeGroup.visible = false;
    this.group.add(this.bullseyeGroup);

    scene.add(this.group);
  }

  public updateTrajectory(
    origin: Vec3,
    aim: AimState,
    physics: PhysicsWorld,
    fullArc: boolean,
  ): TrajectoryResult {
    const rawPoints = computeTrajectoryPoints(origin, aim, 0.042, 3.0, -2.5);
    const points: Vec3[] = [rawPoints[0]];
    let hitPoint: Vec3 | null = null;
    let hitNormal: Vec3 | null = null;
    let hitMaterial: BlockMaterialType | 'pig' | 'ground' | 'boulder' | 'spring' | null = null;

    for (let i = 1; i < rawPoints.length; i++) {
      const hit = physics.castSegment(rawPoints[i - 1], rawPoints[i]);
      if (hit) {
        points.push(hit.point);
        hitPoint = hit.point;
        hitNormal = hit.normal;
        hitMaterial =
          hit.tag.kind === 'block'
            ? (hit.tag.material ?? 'wood')
            : hit.tag.kind === 'pig'
              ? 'pig'
              : hit.tag.kind === 'boulder'
                ? 'boulder'
                : hit.tag.kind === 'spring'
                  ? 'spring'
                  : 'ground';
        break;
      }
      points.push(rawPoints[i]);
    }

    // Render either full arc (Casual) or first ~68% fading smoothly (Normal)
    const maxVisibleCount = fullArc
      ? Math.min(points.length, MAX_ARC_DOTS)
      : Math.min(Math.max(8, Math.floor(points.length * 0.72)), MAX_ARC_DOTS);

    for (let i = 0; i < MAX_ARC_DOTS; i++) {
      const mesh = this.dots[i];
      if (i < maxVisibleCount && i < points.length) {
        const p = points[i];
        mesh.position.set(p.x, p.y, p.z);
        mesh.visible = true;
        const frac = i / Math.max(1, maxVisibleCount - 1);
        const scale = 1.15 - frac * 0.45;
        mesh.scale.setScalar(scale);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = fullArc ? 0.88 - frac * 0.35 : Math.max(0.08, 0.95 - frac * 0.88);
      } else {
        mesh.visible = false;
      }
    }

    this.lastHitPoint = hitPoint;

    if (hitPoint && hitNormal) {
      this.bullseyeGroup.visible = true;
      // Offset slightly along hit normal to eliminate z-fighting
      this.bullseyeGroup.position.set(
        hitPoint.x + hitNormal.x * 0.05,
        hitPoint.y + hitNormal.y * 0.05,
        hitPoint.z + hitNormal.z * 0.05,
      );
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(hitNormal.x, hitNormal.y, hitNormal.z).normalize(),
      );
      this.bullseyeGroup.quaternion.copy(q);

      const isHighValue = hitMaterial === 'pig' || hitMaterial === 'tnt' || hitMaterial === 'spring' || hitMaterial === 'boulder';
      this.lockRing.visible = isHighValue;

      if (hitMaterial === 'stone') {
        this.ringMat.color.setHex(0xef4444);
        this.dotMat.color.setHex(0xfca5a5);
      } else if (hitMaterial === 'spring') {
        this.ringMat.color.setHex(0xf472b6);
        this.lockMat.color.setHex(0xfef08a);
        this.dotMat.color.setHex(0xffffff);
      } else if (hitMaterial === 'pig' || hitMaterial === 'tnt' || hitMaterial === 'boulder') {
        this.ringMat.color.setHex(0xfbbf24);
        this.lockMat.color.setHex(0x4ade80);
        this.dotMat.color.setHex(0x4ade80);
      } else if (hitMaterial === 'wood' || hitMaterial === 'glass') {
        this.ringMat.color.setHex(0x4ade80);
        this.dotMat.color.setHex(0xfef08a);
      } else {
        this.ringMat.color.setHex(0xe2e8f0);
        this.dotMat.color.setHex(0xffffff);
      }
    } else {
      this.bullseyeGroup.visible = false;
    }

    return {
      points,
      hitPoint,
      hitNormal,
      hitMaterial,
      flightDuration: points.length * 0.042,
    };
  }

  public recordGhostTrail(points: Vec3[]): void {
    const count = Math.min(points.length, MAX_ARC_DOTS);
    for (let i = 0; i < MAX_ARC_DOTS; i++) {
      const mesh = this.ghostDots[i];
      if (i < count && i % 2 === 0) {
        mesh.position.set(points[i].x, points[i].y, points[i].z);
        mesh.visible = true;
      } else {
        mesh.visible = false;
      }
    }
  }

  public clearGhostTrail(): void {
    for (const mesh of this.ghostDots) {
      mesh.visible = false;
    }
  }

  public hideActiveArc(): void {
    for (const mesh of this.dots) {
      mesh.visible = false;
    }
    this.bullseyeGroup.visible = false;
    this.lastHitPoint = null;
  }

  public getLastHitPoint(): Vec3 | null {
    return this.lastHitPoint;
  }

  public update(dt: number): void {
    if (!this.bullseyeGroup.visible) return;
    this.pulseTime += dt;
    const s = 1 + Math.sin(this.pulseTime * 7.0) * 0.09;
    this.outerRing.scale.setScalar(s);
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
  }
}
