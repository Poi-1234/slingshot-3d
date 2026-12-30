import RAPIER from '@dimforge/rapier3d-compat';
import { PHYSICS_CONFIG, type BlockMaterialType, type EntityTag, type Vec3 } from '../core/types';
import { BLOCK_MATERIALS, BIRD_SPECS, PIG_SPECS } from './materials';
import type { BirdType, PigTier } from '../core/types';

export interface CollisionImpulseEvent {
  a: EntityTag;
  b: EntityTag;
  impactSpeed: number;
  point: Vec3;
}

export interface RayHitResult {
  point: Vec3;
  normal: Vec3;
  tag: EntityTag;
  toi: number;
}

let rapierReadyPromise: Promise<void> | null = null;

export function ensureRapierInit(): Promise<void> {
  if (!rapierReadyPromise) {
    rapierReadyPromise = RAPIER.init();
  }
  return rapierReadyPromise;
}

export class PhysicsWorld {
  public readonly world: RAPIER.World;
  public readonly eventQueue: RAPIER.EventQueue;
  private readonly colliderTags = new Map<number, EntityTag>();
  private readonly bodyByHandle = new Map<number, RAPIER.RigidBody>();
  private disposed = false;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: PHYSICS_CONFIG.GRAVITY_Y, z: 0 });
    this.world.timestep = PHYSICS_CONFIG.FIXED_DT;
    this.world.integrationParameters.numSolverIterations = 8;
    this.world.integrationParameters.numInternalPgsIterations = 2;
    this.eventQueue = new RAPIER.EventQueue(true);
    this.createIslandGround();
  }

  private createIslandGround(): void {
    // Main floating island top deck collider (Y = 0 surface, spans X[-20..20], Z[-24..22])
    const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(0, -1.0, -1);
    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(20, 1.0, 23)
      .setFriction(0.85)
      .setRestitution(0.05)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const collider = this.world.createCollider(colliderDesc, body);
    this.colliderTags.set(collider.handle, { kind: 'ground', id: 'island_ground' });
  }

  public createBlockBody(
    id: string,
    material: BlockMaterialType,
    pos: Vec3,
    size: Vec3,
    rotationY = 0,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const spec = BLOCK_MATERIALS[material];
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.18)
      .setAngularDamping(0.28)
      .setCanSleep(true);

    if (rotationY !== 0) {
      const half = rotationY * 0.5;
      bodyDesc.setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) });
    }

    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(size.x * 0.5, size.y * 0.5, size.z * 0.5)
      .setDensity(spec.density)
      .setFriction(spec.friction)
      .setRestitution(spec.restitution)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    // Spawn fortress blocks asleep so towers never pre-jitter or collapse before impact
    body.sleep();

    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'block', id, material });
    return { body, collider };
  }

  public createPigBody(
    id: string,
    tier: PigTier,
    pos: Vec3,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const spec = PIG_SPECS[tier];
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.35)
      .setAngularDamping(0.6)
      .setCanSleep(true);

    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.ball(spec.radius)
      .setDensity(spec.density)
      .setFriction(0.7)
      .setRestitution(0.12)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    body.sleep();

    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'pig', id });
    return { body, collider };
  }

  public createBirdBody(
    id: string,
    type: BirdType,
    pos: Vec3,
    initialVelocity: Vec3,
    radiusOverride?: number,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const spec = BIRD_SPECS[type];
    const radius = radiusOverride ?? spec.radius;
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinvel(initialVelocity.x, initialVelocity.y, initialVelocity.z)
      .setLinearDamping(0.0)
      .setAngularDamping(0.25)
      .setCcdEnabled(true);

    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.ball(radius)
      .setDensity(spec.density)
      .setFriction(0.6)
      .setRestitution(0.28)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'bird', id });
    return { body, collider };
  }

  public createEggBody(
    id: string,
    pos: Vec3,
    initialVelocity: Vec3,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinvel(initialVelocity.x, initialVelocity.y, initialVelocity.z)
      .setLinearDamping(0.0)
      .setCcdEnabled(true);

    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.ball(0.32)
      .setDensity(2.4)
      .setFriction(0.5)
      .setRestitution(0.1)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'bird', id });
    return { body, collider };
  }

  public createBoulderBody(
    id: string,
    pos: Vec3,
    radius: number,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.08)
      .setAngularDamping(0.12)
      .setCanSleep(true);

    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.ball(radius)
      .setDensity(4.2)
      .setFriction(0.65)
      .setRestitution(0.12)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    body.sleep();
    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'boulder', id });
    return { body, collider };
  }

  public createSpringPadBody(
    id: string,
    pos: Vec3,
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(pos.x, pos.y + 0.25, pos.z);
    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.cylinder(0.25, 1.35)
      .setFriction(0.2)
      .setRestitution(0.9)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colliderDesc, body);
    this.bodyByHandle.set(body.handle, body);
    this.colliderTags.set(collider.handle, { kind: 'spring', id });
    return { body, collider };
  }

  /** Pulls nearby dynamic blocks & pigs inward with a slight swirl (Purple Vortex!) */
  public applyRadialPull(origin: Vec3, radius: number, strength: number, dt: number): void {
    if (this.disposed) return;
    for (const [handle, tag] of this.colliderTags.entries()) {
      if (tag.kind === 'ground' || tag.kind === 'bird') continue;
      const collider = this.world.getCollider(handle);
      if (!collider) continue;
      const body = collider.parent();
      if (!body || !body.isDynamic()) continue;

      const t = body.translation();
      const dx = origin.x - t.x;
      const dy = origin.y - t.y + 0.8;
      const dz = origin.z - t.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius || dist < 0.2) continue;

      const falloff = 0.35 + 0.65 * (1 - dist / radius);
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;
      // Add subtle tangential swirl around Y axis
      const swirlX = -nz * 0.35;
      const swirlZ = nx * 0.35;
      const mag = strength * falloff * body.mass() * dt;
      body.wakeUp();
      body.applyImpulse(
        { x: (nx + swirlX) * mag, y: ny * mag, z: (nz + swirlZ) * mag },
        true,
      );
    }
  }

  public removeBody(body: RAPIER.RigidBody, collider: RAPIER.Collider): void {
    if (this.disposed) return;
    this.colliderTags.delete(collider.handle);
    this.bodyByHandle.delete(body.handle);
    if (this.world.bodies.contains(body.handle)) {
      this.world.removeRigidBody(body);
    }
  }

  public step(onCollision: (ev: CollisionImpulseEvent) => void): void {
    if (this.disposed) return;
    this.world.step(this.eventQueue);

    this.eventQueue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const tagA = this.colliderTags.get(h1);
      const tagB = this.colliderTags.get(h2);
      if (!tagA || !tagB) return;

      const colA = this.world.getCollider(h1);
      const colB = this.world.getCollider(h2);
      if (!colA || !colB) return;

      const bodyA = colA.parent();
      const bodyB = colB.parent();

      const velA = bodyA ? bodyA.linvel() : { x: 0, y: 0, z: 0 };
      const velB = bodyB ? bodyB.linvel() : { x: 0, y: 0, z: 0 };
      const dvx = velA.x - velB.x;
      const dvy = velA.y - velB.y;
      const dvz = velA.z - velB.z;
      const impactSpeed = Math.hypot(dvx, dvy, dvz);

      const posA = colA.translation();
      const posB = colB.translation();
      const point: Vec3 = {
        x: (posA.x + posB.x) * 0.5,
        y: (posA.y + posB.y) * 0.5,
        z: (posA.z + posB.z) * 0.5,
      };

      onCollision({ a: tagA, b: tagB, impactSpeed, point });
    });
  }

  public castSegment(from: Vec3, to: Vec3): RayHitResult | null {
    if (this.disposed) return null;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-5) return null;

    const ray = new RAPIER.Ray(from, { x: dx / len, y: dy / len, z: dz / len });
    const hit = this.world.castRayAndGetNormal(ray, len, true);
    if (!hit) return null;

    const tag = this.colliderTags.get(hit.collider.handle);
    if (!tag || tag.kind === 'bird') return null;

    const p = ray.pointAt(hit.timeOfImpact);
    return {
      point: { x: p.x, y: p.y, z: p.z },
      normal: { x: hit.normal.x, y: hit.normal.y, z: hit.normal.z },
      tag,
      toi: hit.timeOfImpact,
    };
  }

  public applyRadialImpulse(
    origin: Vec3,
    radius: number,
    maxImpulse: number,
    upwardBias = 0.35,
  ): Array<{ tag: EntityTag; falloff: number; pos: Vec3 }> {
    const affected: Array<{ tag: EntityTag; falloff: number; pos: Vec3 }> = [];
    if (this.disposed) return affected;

    for (const [handle, tag] of this.colliderTags.entries()) {
      if (tag.kind === 'ground') continue;
      const collider = this.world.getCollider(handle);
      if (!collider) continue;
      const body = collider.parent();
      if (!body || !body.isDynamic()) continue;

      const t = body.translation();
      const dx = t.x - origin.x;
      const dy = t.y - origin.y;
      const dz = t.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius) continue;

      const falloff = Math.max(0, 1 - dist / radius);
      const nx = dist > 0.01 ? dx / dist : 0;
      const ny = dist > 0.01 ? dy / dist + upwardBias : 1;
      const nz = dist > 0.01 ? dz / dist : 0;
      const nLen = Math.hypot(nx, ny, nz) || 1;

      const impulseMag = maxImpulse * (0.35 + 0.65 * falloff) * body.mass();
      body.wakeUp();
      body.applyImpulse(
        {
          x: (nx / nLen) * impulseMag,
          y: (ny / nLen) * impulseMag,
          z: (nz / nLen) * impulseMag,
        },
        true,
      );

      affected.push({ tag, falloff, pos: { x: t.x, y: t.y, z: t.z } });
    }
    return affected;
  }

  public wakeAllDynamicBodies(): void {
    for (const body of this.bodyByHandle.values()) {
      if (body.isDynamic()) body.wakeUp();
    }
  }

  public areFortressBodiesSettled(speedThreshold = 0.22): boolean {
    for (const [handle, tag] of this.colliderTags.entries()) {
      if (tag.kind === 'ground') continue;
      const col = this.world.getCollider(handle);
      const body = col?.parent();
      if (!body || !body.isDynamic() || body.isSleeping()) continue;
      const v = body.linvel();
      if (Math.hypot(v.x, v.y, v.z) > speedThreshold) {
        return false;
      }
    }
    return true;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.colliderTags.clear();
    this.bodyByHandle.clear();
    this.eventQueue.free();
    this.world.free();
  }
}
