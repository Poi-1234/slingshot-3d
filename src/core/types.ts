import type * as THREE from 'three';

export type BirdType = 'red' | 'yellow' | 'blue' | 'black' | 'white' | 'purple';

export type PigTier = 'grunt' | 'helmet' | 'king';

export type BlockMaterialType = 'glass' | 'wood' | 'stone' | 'tnt';

export type BiomeTheme = 'meadow' | 'desert' | 'frost' | 'volcano';

export type GamePhase =
  | 'intro'
  | 'idle'
  | 'aiming'
  | 'flying'
  | 'impact'
  | 'settling'
  | 'victory'
  | 'defeat';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AimState {
  /** Horizontal yaw angle in radians (0 = straight downrange -Z, positive = right +X) */
  yaw: number;
  /** Vertical pitch elevation in radians (> 0 aims upward) */
  pitch: number;
  /** Pull power normalized in [0.10, 1.00] */
  power: number;
}

export interface GameSettings {
  invertX: boolean;
  invertY: boolean;
  fullArc: boolean;
  sensitivity: number;
  volume: number;
}

export interface BlockBlueprint {
  id: string;
  material: BlockMaterialType;
  position: Vec3;
  /** Full width (X), height (Y), depth (Z) in meters */
  size: Vec3;
  rotationY?: number;
}

export interface PigBlueprint {
  id: string;
  tier: PigTier;
  position: Vec3;
}

export interface BoulderBlueprint {
  id: string;
  position: Vec3;
  radius: number;
}

export interface SpringPadBlueprint {
  id: string;
  position: Vec3;
  bounceVelocity: Vec3;
}

export interface LevelBlueprint {
  id: number;
  name: string;
  biome: BiomeTheme;
  birds: BirdType[];
  slingshotPos: Vec3;
  fortressCenter: Vec3;
  starThresholds: [number, number, number];
  blocks: BlockBlueprint[];
  pigs: PigBlueprint[];
  boulders?: BoulderBlueprint[];
  springs?: SpringPadBlueprint[];
}

export interface TrajectoryResult {
  points: Vec3[];
  hitPoint: Vec3 | null;
  hitNormal: Vec3 | null;
  hitMaterial: BlockMaterialType | 'pig' | 'ground' | 'boulder' | 'spring' | null;
  flightDuration: number;
}

export interface RadarSnapshot {
  fortressCenter: Vec3;
  slingshotPos: Vec3;
  blocks: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    material: BlockMaterialType;
    alive: boolean;
  }>;
  pigs: Array<{
    x: number;
    z: number;
    tier: PigTier;
    alive: boolean;
  }>;
  boulders: Array<{ x: number; z: number; r: number }>;
  springs: Array<{ x: number; z: number }>;
  aimHit: Vec3 | null;
  activeBirdPos: Vec3 | null;
  aimYaw: number;
  isAiming: boolean;
}

export interface EntityTag {
  kind: 'bird' | 'pig' | 'block' | 'ground' | 'boulder' | 'spring';
  id: string;
  material?: BlockMaterialType;
  mesh?: THREE.Object3D;
}

export const PHYSICS_CONFIG = {
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
  GRAVITY_Y: -18.0,
  MIN_LAUNCH_SPEED: 11.0,
  MAX_LAUNCH_SPEED: 34.0,
  DEFAULT_POWER: 0.55,
  MIN_POWER: 0.1,
  MAX_POWER: 1.0,
  MAX_YAW_RAD: (38 * Math.PI) / 180,
  MIN_PITCH_RAD: (4 * Math.PI) / 180,
  MAX_PITCH_RAD: (62 * Math.PI) / 180,
  DEFAULT_PITCH_RAD: (23 * Math.PI) / 180,
  SETTLE_GRACE_SEC: 0.6,
  BIRD_RADIUS: 0.44,
  ISLAND_FALL_Y: -6.0,
} as const;
