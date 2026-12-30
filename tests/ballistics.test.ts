import { describe, it, expect, beforeAll } from 'vitest';
import {
  computeLaunchVelocity,
  computePouchPosition,
  sampleBallisticPoint,
  computeTrajectoryPoints,
} from '../src/aim/ballistics';
import { ensureRapierInit, PhysicsWorld } from '../src/physics/PhysicsWorld';
import { PHYSICS_CONFIG } from '../src/core/types';
import { CAMPAIGN_LEVELS } from '../src/levels/levels';
import { generateEndlessLevel } from '../src/levels/procedural';

describe('Ballistic Solver & Rapier3D Physics Parity', () => {
  beforeAll(async () => {
    await ensureRapierInit();
  });

  it('computes downrange (-Z) launch velocity and clamps power within [0.10, 1.00]', () => {
    const vMin = computeLaunchVelocity({ yaw: 0, pitch: 0, power: -1 });
    const vMax = computeLaunchVelocity({ yaw: 0, pitch: 0, power: 5 });

    expect(vMin.z).toBeLessThan(0);
    expect(Math.abs(vMin.z)).toBeCloseTo(
      PHYSICS_CONFIG.MIN_LAUNCH_SPEED +
        PHYSICS_CONFIG.MIN_POWER * (PHYSICS_CONFIG.MAX_LAUNCH_SPEED - PHYSICS_CONFIG.MIN_LAUNCH_SPEED),
      4,
    );
    expect(Math.abs(vMax.z)).toBeCloseTo(PHYSICS_CONFIG.MAX_LAUNCH_SPEED, 4);
  });

  it('retracts pouch further toward +Z as power increases', () => {
    const fork = { x: 0, y: 3.05, z: 14 };
    const low = computePouchPosition(fork, { yaw: 0, pitch: 0.3, power: 0.2 });
    const high = computePouchPosition(fork, { yaw: 0, pitch: 0.3, power: 0.95 });

    expect(high.z).toBeGreaterThan(low.z);
  });

  it('matches Rapier3D launched bird flight trajectory within 0.08m after 0.5s', () => {
    const physics = new PhysicsWorld();
    const aim = { yaw: 0.12, pitch: 0.42, power: 0.65 };
    const origin = { x: 0, y: 3.0, z: 14.0 };
    const vel = computeLaunchVelocity(aim);

    const { body } = physics.createBirdBody('test_bird', 'red', origin, vel);

    const steps = 30;
    for (let i = 0; i < steps; i++) {
      physics.step(() => {});
    }

    const actual = body.translation();
    const predicted = sampleBallisticPoint(origin, vel, steps * PHYSICS_CONFIG.FIXED_DT);
    const err = Math.hypot(
      actual.x - predicted.x,
      actual.y - predicted.y,
      actual.z - predicted.z,
    );

    physics.dispose();
    expect(err).toBeLessThan(0.08);
  });

  it('generates trajectory points reaching downrange fortress at default 55% power', () => {
    const pts = computeTrajectoryPoints(
      { x: 0, y: 3.0, z: 14.0 },
      { yaw: 0, pitch: PHYSICS_CONFIG.DEFAULT_PITCH_RAD, power: PHYSICS_CONFIG.DEFAULT_POWER },
    );
    const last = pts[pts.length - 1];
    expect(pts.length).toBeGreaterThan(15);
    expect(last.z).toBeLessThan(-6);
  });

  for (const level of CAMPAIGN_LEVELS) {
    it(`keeps Level ${level.id} (${level.name}) 3D fortress 100% stable for 2s without pre-collapsing`, () => {
      const physics = new PhysicsWorld();
      const bodies = [
        ...level.blocks.map((b) => ({
          id: b.id,
          startY: b.position.y,
          body: physics.createBlockBody(b.id, b.material, b.position, b.size, b.rotationY ?? 0).body,
        })),
        ...level.pigs.map((p) => ({
          id: p.id,
          startY: p.position.y,
          body: physics.createPigBody(p.id, p.tier, p.position).body,
        })),
        ...(level.boulders ?? []).map((bo) => ({
          id: bo.id,
          startY: bo.position.y,
          body: physics.createBoulderBody(bo.id, bo.position, bo.radius).body,
        })),
      ];

      for (let i = 0; i < 120; i++) {
        physics.step(() => {});
      }

      for (const item of bodies) {
        const curr = item.body.translation();
        expect(
          Math.abs(curr.y - item.startY),
          `Level ${level.id} entity ${item.id} drifted vertically`,
        ).toBeLessThan(0.05);
      }

      physics.dispose();
    });
  }

  for (let wave = 1; wave <= 6; wave++) {
    it(`generates Endless Wave ${wave} 3D fortress 100% stable for 2s in Rapier3D`, () => {
      const level = generateEndlessLevel(wave);
      expect(level.pigs.length).toBeGreaterThanOrEqual(2);
      const physics = new PhysicsWorld();
      const bodies = [
        ...level.blocks.map((b) => ({
          id: b.id,
          startY: b.position.y,
          body: physics.createBlockBody(b.id, b.material, b.position, b.size, b.rotationY ?? 0).body,
        })),
        ...level.pigs.map((p) => ({
          id: p.id,
          startY: p.position.y,
          body: physics.createPigBody(p.id, p.tier, p.position).body,
        })),
        ...(level.boulders ?? []).map((bo) => ({
          id: bo.id,
          startY: bo.position.y,
          body: physics.createBoulderBody(bo.id, bo.position, bo.radius).body,
        })),
      ];

      for (let i = 0; i < 120; i++) {
        physics.step(() => {});
      }

      for (const item of bodies) {
        const curr = item.body.translation();
        expect(
          Math.abs(curr.y - item.startY),
          `Endless Wave ${wave} entity ${item.id} drifted vertically`,
        ).toBeLessThan(0.05);
      }

      physics.dispose();
    });
  }
});
