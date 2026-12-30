import { PHYSICS_CONFIG, type AimState, type Vec3 } from '../core/types';

/**
 * Computes the exact launch velocity vector (m/s) from AimState.
 * Yaw = 0 points straight downrange (-Z). Positive yaw aims right (+X).
 * Positive pitch aims upward (+Y).
 */
export function computeLaunchVelocity(aim: AimState): Vec3 {
  const clampedPower = Math.min(
    PHYSICS_CONFIG.MAX_POWER,
    Math.max(PHYSICS_CONFIG.MIN_POWER, aim.power),
  );
  const speed =
    PHYSICS_CONFIG.MIN_LAUNCH_SPEED +
    clampedPower * (PHYSICS_CONFIG.MAX_LAUNCH_SPEED - PHYSICS_CONFIG.MIN_LAUNCH_SPEED);

  const cosPitch = Math.cos(aim.pitch);
  return {
    x: Math.sin(aim.yaw) * cosPitch * speed,
    y: Math.sin(aim.pitch) * speed,
    z: -Math.cos(aim.yaw) * cosPitch * speed,
  };
}

/**
 * Computes the 3D pouch offset behind the slingshot fork center so the pouch
 * physically retracts toward the player as pull power increases and moves
 * opposite the launch direction.
 */
export function computePouchPosition(forkCenter: Vec3, aim: AimState): Vec3 {
  const pullDist = 0.45 + aim.power * 1.45;
  const cosPitch = Math.cos(aim.pitch);
  const dirX = Math.sin(aim.yaw) * cosPitch;
  const dirY = Math.sin(aim.pitch);
  const dirZ = -Math.cos(aim.yaw) * cosPitch;

  return {
    x: forkCenter.x - dirX * pullDist,
    y: Math.max(0.75, forkCenter.y - dirY * pullDist),
    z: forkCenter.z - dirZ * pullDist,
  };
}

/**
 * Exact deterministic ballistic point at time t (seconds), matching Rapier3D
 * with linearDamping = 0 and gravity = PHYSICS_CONFIG.GRAVITY_Y.
 */
export function sampleBallisticPoint(origin: Vec3, velocity: Vec3, t: number): Vec3 {
  return {
    x: origin.x + velocity.x * t,
    y: origin.y + velocity.y * t + 0.5 * PHYSICS_CONFIG.GRAVITY_Y * t * t,
    z: origin.z + velocity.z * t,
  };
}

/**
 * Generates evenly spaced ballistic curve points along the launch arc.
 */
export function computeTrajectoryPoints(
  origin: Vec3,
  aim: AimState,
  stepDt = 0.045,
  maxDuration = 3.2,
  floorY = -2.0,
): Vec3[] {
  const velocity = computeLaunchVelocity(aim);
  const points: Vec3[] = [];
  for (let t = 0; t <= maxDuration; t += stepDt) {
    const p = sampleBallisticPoint(origin, velocity, t);
    points.push(p);
    if (p.y < floorY) break;
  }
  return points;
}
