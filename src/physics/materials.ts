import type { BirdType, BlockMaterialType, PigTier } from '../core/types';

export interface MaterialSpec {
  density: number;
  friction: number;
  restitution: number;
  maxHp: number;
  damageThreshold: number;
  scoreValue: number;
  color: number;
  damagedColor: number;
  opacity: number;
  roughness: number;
  metalness: number;
}

export const BLOCK_MATERIALS: Record<BlockMaterialType, MaterialSpec> = {
  glass: {
    density: 0.75,
    friction: 0.55,
    restitution: 0.04,
    maxHp: 22,
    damageThreshold: 3.2,
    scoreValue: 500,
    color: 0x7dd3fc,
    damagedColor: 0xbae6fd,
    opacity: 0.68,
    roughness: 0.12,
    metalness: 0.08,
  },
  wood: {
    density: 1.25,
    friction: 0.78,
    restitution: 0.04,
    maxHp: 58,
    damageThreshold: 5.5,
    scoreValue: 650,
    color: 0xd49553,
    damagedColor: 0xa66b32,
    opacity: 1.0,
    roughness: 0.78,
    metalness: 0.02,
  },
  stone: {
    density: 2.8,
    friction: 0.85,
    restitution: 0.03,
    maxHp: 155,
    damageThreshold: 10.5,
    scoreValue: 900,
    color: 0x8b95a5,
    damagedColor: 0x5c6573,
    opacity: 1.0,
    roughness: 0.9,
    metalness: 0.05,
  },
  tnt: {
    density: 1.1,
    friction: 0.75,
    restitution: 0.04,
    maxHp: 14,
    damageThreshold: 2.4,
    scoreValue: 1200,
    color: 0xdc2626,
    damagedColor: 0xf97316,
    opacity: 1.0,
    roughness: 0.65,
    metalness: 0.05,
  },
};

export interface PigSpec {
  radius: number;
  density: number;
  maxHp: number;
  damageThreshold: number;
  scoreValue: number;
  color: number;
}

export const PIG_SPECS: Record<PigTier, PigSpec> = {
  grunt: {
    radius: 0.46,
    density: 0.9,
    maxHp: 24,
    damageThreshold: 3.8,
    scoreValue: 5000,
    color: 0x65c94d,
  },
  helmet: {
    radius: 0.48,
    density: 1.1,
    maxHp: 46,
    damageThreshold: 5.8,
    scoreValue: 6500,
    color: 0x58b842,
  },
  king: {
    radius: 0.68,
    density: 1.35,
    maxHp: 85,
    damageThreshold: 7.5,
    scoreValue: 10000,
    color: 0x4ead38,
  },
};

export interface BirdSpec {
  name: string;
  radius: number;
  density: number;
  color: number;
  accentColor: number;
  powerLabel: string;
}

export const BIRD_SPECS: Record<BirdType, BirdSpec> = {
  red: {
    name: 'Striker',
    radius: 0.44,
    density: 2.2,
    color: 0xe11d48,
    accentColor: 0xfde047,
    powerLabel: '360° Sonic Push',
  },
  yellow: {
    name: 'Dart',
    radius: 0.41,
    density: 1.9,
    color: 0xfacc15,
    accentColor: 0xf97316,
    powerLabel: 'Supersonic Dash',
  },
  blue: {
    name: 'Trio',
    radius: 0.34,
    density: 1.5,
    color: 0x38bdf8,
    accentColor: 0xfef08a,
    powerLabel: '3D Triangle Split',
  },
  black: {
    name: 'Boomer',
    radius: 0.52,
    density: 3.2,
    color: 0x1f2937,
    accentColor: 0xf97316,
    powerLabel: 'Shockwave Bomb',
  },
  white: {
    name: 'Dropper',
    radius: 0.48,
    density: 2.3,
    color: 0xf8fafc,
    accentColor: 0xf59e0b,
    powerLabel: 'Air-Drop Egg',
  },
  purple: {
    name: 'Vortex',
    radius: 0.47,
    density: 2.4,
    color: 0x8b5cf6,
    accentColor: 0x38bdf8,
    powerLabel: 'Gravity Vortex',
  },
};
