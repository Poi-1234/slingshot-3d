import * as THREE from 'three';
import type { Vec3 } from '../core/types';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scaleEnd: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface VortexVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  life: number;
  maxLife: number;
}

export class VfxManager {
  private readonly group = new THREE.Group();
  private readonly particles: Particle[] = [];
  private readonly rings: ShockwaveRing[] = [];
  private readonly vortices: VortexVisual[] = [];
  private readonly boxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private readonly sphereGeo = new THREE.SphereGeometry(0.22, 8, 8);
  private readonly ringGeo = new THREE.RingGeometry(0.45, 0.72, 28);
  private readonly flightPuffs: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public spawnFlightPuff(origin: Vec3, color = 0xffffff, size = 0.16): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
    });
    const mesh = new THREE.Mesh(this.sphereGeo, mat);
    mesh.position.set(origin.x, origin.y, origin.z);
    mesh.scale.setScalar(size / 0.22);
    this.group.add(mesh);
    this.flightPuffs.push(mesh);
    if (this.flightPuffs.length > 65) {
      const oldest = this.flightPuffs.shift()!;
      this.group.remove(oldest);
      (oldest.material as THREE.Material).dispose();
    }
  }

  public clearFlightPuffs(): void {
    for (const m of this.flightPuffs) {
      this.group.remove(m);
      (m.material as THREE.Material).dispose();
    }
    this.flightPuffs.length = 0;
  }

  public spawnVortexVisual(origin: Vec3, maxLife = 1.35): void {
    const g = new THREE.Group();
    g.position.set(origin.x, origin.y, origin.z);

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.7, 1),
      new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.85 }),
    );
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.85 }),
    );
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 }),
    );
    ringB.rotation.x = Math.PI / 2;

    g.add(core, ringA, ringB);
    this.group.add(g);
    this.vortices.push({ group: g, core, ringA, ringB, life: 0, maxLife });
  }

  public spawnDebrisBurst(origin: Vec3, color: number, count = 12, speed = 8): void {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(origin.x, origin.y, origin.z);
      mesh.scale.set(
        0.5 + Math.random() * 1.1,
        0.35 + Math.random() * 0.8,
        0.5 + Math.random() * 1.1,
      );
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 1.6,
          2.0 + Math.random() * speed,
          (Math.random() - 0.5) * speed * 1.6,
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
        ),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        gravity: -18,
        scaleEnd: 0.05,
      });
    }
  }

  public spawnFeatherBurst(origin: Vec3, color: number, count = 10): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(origin.x, origin.y, origin.z);
      mesh.scale.set(0.65, 0.14, 0.35);
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 7.5,
          2.5 + Math.random() * 5.0,
          (Math.random() - 0.5) * 7.5,
        ),
        rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        gravity: -5.5,
        scaleEnd: 0.08,
      });
    }
  }

  public spawnPigPop(origin: Vec3): void {
    const smokeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    for (let i = 0; i < 12; i++) {
      const isStar = i < 4;
      const mesh = new THREE.Mesh(this.sphereGeo, isStar ? starMat : smokeMat);
      mesh.position.set(origin.x, origin.y, origin.z);
      mesh.scale.setScalar(isStar ? 0.55 : 0.9 + Math.random() * 0.8);
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          1.5 + Math.random() * 5.5,
          (Math.random() - 0.5) * 6.5,
        ),
        rotVel: new THREE.Vector3(3, 3, 3),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.3,
        gravity: isStar ? -8 : 1.5,
        scaleEnd: 0.05,
      });
    }
    this.spawnShockwave(origin, 0x4ade80, 3.2, 0.35);
  }

  public spawnExplosion(origin: Vec3, radius = 6.5, colorOverride?: number): void {
    const fireColors = colorOverride
      ? [colorOverride, 0x38bdf8, 0xfef08a, 0x4c1d95]
      : [0xfef08a, 0xf97316, 0xef4444, 0x374151];
    for (let i = 0; i < 24; i++) {
      const color = fireColors[i % fireColors.length];
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(this.sphereGeo, mat);
      mesh.position.set(origin.x, origin.y, origin.z);
      mesh.scale.setScalar(1.2 + Math.random() * 1.4);
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          3.5 + Math.random() * 12,
          (Math.random() - 0.5) * 16,
        ),
        rotVel: new THREE.Vector3(4, 4, 4),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
        gravity: -10,
        scaleEnd: 0.02,
      });
    }
    this.spawnShockwave(origin, colorOverride ?? 0xf97316, radius * 1.25, 0.45);
  }

  public spawnShockwave(origin: Vec3, color: number, maxScale = 6.0, maxLife = 0.4): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(origin.x, origin.y + 0.15, origin.z);
    mesh.rotation.x = -Math.PI / 2;
    this.group.add(mesh);
    this.rings.push({ mesh, mat, life: 0, maxLife, maxScale });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const t = p.life / p.maxLife;
      const scale = Math.max(p.scaleEnd, 1 - t * (1 - p.scaleEnd));
      p.mesh.scale.multiplyScalar(0.96 + scale * 0.04);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.group.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.life / r.maxLife;
      r.mesh.scale.setScalar(0.5 + t * r.maxScale);
      r.mat.opacity = 0.85 * (1 - t);
    }

    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.life += dt;
      if (v.life >= v.maxLife) {
        this.group.remove(v.group);
        this.vortices.splice(i, 1);
        continue;
      }
      const t = v.life / v.maxLife;
      v.core.rotation.y += dt * 8;
      v.core.rotation.x += dt * 5;
      v.core.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.8);
      v.ringA.rotation.z += dt * 6;
      v.ringA.rotation.x += dt * 4;
      v.ringB.rotation.y -= dt * 7;
      const pulse = 1.2 - t * 0.55;
      v.ringA.scale.setScalar(pulse);
      v.ringB.scale.setScalar(pulse);
    }
  }

  public clear(): void {
    this.clearFlightPuffs();
    for (const p of this.particles) this.group.remove(p.mesh);
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mat.dispose();
    }
    for (const v of this.vortices) this.group.remove(v.group);
    this.particles.length = 0;
    this.rings.length = 0;
    this.vortices.length = 0;
  }

  public dispose(scene: THREE.Scene): void {
    this.clear();
    scene.remove(this.group);
  }
}
