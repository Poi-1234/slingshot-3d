import type {
  BiomeTheme,
  BirdType,
  BlockBlueprint,
  BlockMaterialType,
  BoulderBlueprint,
  LevelBlueprint,
  PigBlueprint,
  SpringPadBlueprint,
} from '../core/types';

const BIOMES: BiomeTheme[] = ['meadow', 'desert', 'frost', 'volcano'];
const ALL_BIRDS: BirdType[] = ['red', 'yellow', 'blue', 'black', 'white', 'purple'];

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/**
 * Deterministic procedural 3D fortress generator for Endless Mode.
 * Every generated structure is mathematically flush-stacked from Y = 0 upward
 * so towers stand 100% motionless in Rapier3D before the first shot.
 */
export function generateEndlessLevel(wave: number, seedOffset = 0): LevelBlueprint {
  const safeWave = Math.max(1, Math.floor(wave));
  const rng = createRng(safeWave * 7919 + seedOffset * 104729 + 42);
  const biome = BIOMES[(safeWave - 1) % BIOMES.length];

  const blocks: BlockBlueprint[] = [];
  const pigs: PigBlueprint[] = [];
  const boulders: BoulderBlueprint[] = [];
  const springs: SpringPadBlueprint[] = [];

  let seq = 0;
  const uid = (prefix: string): string => `e${safeWave}_${prefix}_${++seq}`;

  const pickMat = (allowStone: boolean): BlockMaterialType => {
    const r = rng();
    if (allowStone && r < 0.34) return 'stone';
    if (r < 0.68) return 'wood';
    return 'glass';
  };

  // Helper: build a mathematically flush 1- or 2-story 3D tower at (cx, cz)
  const addTower = (
    cx: number,
    cz: number,
    stories: 1 | 2,
    width: number,
    depth: number,
    baseMat: BlockMaterialType,
    topMat: BlockMaterialType,
    withTntCore: boolean,
    withBoulderOnTop: boolean,
    isBossCenter: boolean,
  ): void => {
    const pillarH = 2.4;
    const deckH = 0.36;
    const pillarW = 0.55;
    const dx = width * 0.5 - pillarW * 0.5;
    const dz = depth * 0.5 - pillarW * 0.5;

    // 4 Ground corner pillars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        blocks.push({
          id: uid('p1'),
          material: baseMat,
          position: { x: cx + sx * dx, y: pillarH * 0.5, z: cz + sz * dz },
          size: { x: pillarW, y: pillarH, z: pillarW },
        });
      }
    }

    // Floor 1 interior: TNT core or Grunt Pig
    if (withTntCore) {
      blocks.push({
        id: uid('tnt'),
        material: 'tnt',
        position: { x: cx, y: 0.5, z: cz },
        size: { x: 1.0, y: 1.0, z: 1.0 },
      });
    } else {
      pigs.push({
        id: uid('pig'),
        tier: safeWave >= 3 && rng() < 0.35 ? 'helmet' : 'grunt',
        position: { x: cx, y: 0.48, z: cz },
      });
    }

    // Floor 1 Deck
    const deck1Y = pillarH + deckH * 0.5;
    const deck1Top = pillarH + deckH;
    blocks.push({
      id: uid('d1'),
      material: baseMat,
      position: { x: cx, y: deck1Y, z: cz },
      size: { x: width + 0.35, y: deckH, z: depth + 0.35 },
    });

    if (stories === 1) {
      if (withBoulderOnTop) {
        boulders.push({
          id: uid('boulder'),
          position: { x: cx, y: deck1Top + 0.9, z: cz },
          radius: 0.9,
        });
      } else {
        const tier = isBossCenter ? 'king' : safeWave >= 2 && rng() < 0.45 ? 'helmet' : 'grunt';
        const r = tier === 'king' ? 0.68 : tier === 'helmet' ? 0.48 : 0.46;
        pigs.push({
          id: uid('pig'),
          tier,
          position: { x: cx, y: deck1Top + r, z: cz },
        });
      }
      return;
    }

    // Floor 2 pillars
    const p2H = 2.0;
    const p2W = 0.46;
    const dx2 = width * 0.42 - p2W * 0.5;
    const dz2 = depth * 0.42 - p2W * 0.5;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        blocks.push({
          id: uid('p2'),
          material: topMat,
          position: { x: cx + sx * dx2, y: deck1Top + p2H * 0.5, z: cz + sz * dz2 },
          size: { x: p2W, y: p2H, z: p2W },
        });
      }
    }

    // Floor 2 occupant (King Pig on every 3rd boss wave!)
    const f2Tier = isBossCenter ? 'king' : safeWave >= 2 ? 'helmet' : 'grunt';
    const f2R = f2Tier === 'king' ? 0.68 : f2Tier === 'helmet' ? 0.48 : 0.46;
    pigs.push({
      id: uid('pig'),
      tier: f2Tier,
      position: { x: cx, y: deck1Top + f2R, z: cz },
    });

    // Floor 2 roof
    const roofY = deck1Top + p2H + deckH * 0.5;
    const roofTop = deck1Top + p2H + deckH;
    blocks.push({
      id: uid('roof'),
      material: topMat,
      position: { x: cx, y: roofY, z: cz },
      size: { x: width * 0.96, y: deckH, z: depth * 0.96 },
    });

    if (withBoulderOnTop) {
      boulders.push({
        id: uid('boulder'),
        position: { x: cx, y: roofTop + 0.85, z: cz },
        radius: 0.85,
      });
    }
  };

  const isBossWave = safeWave % 3 === 0;

  // Central main keep
  addTower(
    0,
    -10.5,
    2,
    isBossWave ? 4.4 : 3.8,
    3.2,
    safeWave >= 3 ? 'stone' : 'wood',
    pickMat(false),
    true,
    false,
    isBossWave,
  );

  // Left & Right flanking wings
  const wingStories: 1 | 2 = safeWave >= 4 && rng() < 0.5 ? 2 : 1;
  const useBoulderLeft = safeWave >= 3 && rng() < 0.55;
  const useBoulderRight = safeWave >= 3 && !useBoulderLeft && rng() < 0.55;

  addTower(-4.8, -9.8, wingStories, 2.7, 2.4, pickMat(safeWave >= 2), pickMat(false), false, useBoulderLeft, false);
  addTower(4.8, -9.8, wingStories, 2.7, 2.4, pickMat(safeWave >= 2), pickMat(false), false, useBoulderRight, false);

  // Hidden Back Courtyard Guard (showcases Top-Right Radar!)
  if (safeWave >= 2) {
    addTower(
      (rng() - 0.5) * 3.0,
      -14.6,
      1,
      3.0,
      2.1,
      pickMat(safeWave >= 4),
      'wood',
      rng() < 0.45,
      false,
      false,
    );
  }

  // Front Defensive Wall + Spring Bounce Pads on Wave 4+
  if (safeWave >= 4 && rng() < 0.65) {
    blocks.push({
      id: uid('wall_l'),
      material: 'stone',
      position: { x: -2.4, y: 1.7, z: -6.8 },
      size: { x: 2.6, y: 3.4, z: 0.75 },
    });
    blocks.push({
      id: uid('wall_r'),
      material: 'stone',
      position: { x: 2.4, y: 1.7, z: -6.8 },
      size: { x: 2.6, y: 3.4, z: 0.75 },
    });
    springs.push({
      id: uid('spring'),
      position: { x: 0, y: 0, z: -2.6 },
      bounceVelocity: { x: 0, y: 14.8, z: -6.8 },
    });
  }

  // Build varied bird roster scaled to wave complexity
  const birdCount = Math.min(6, 4 + Math.floor((safeWave + 1) / 2));
  const birds: BirdType[] = [];
  for (let i = 0; i < birdCount; i++) {
    const idx = Math.floor(rng() * ALL_BIRDS.length);
    birds.push(ALL_BIRDS[idx]);
  }
  // Guarantee at least one heavy breaker on boss waves
  if (isBossWave && !birds.includes('black') && !birds.includes('purple')) {
    birds[0] = 'purple';
  }

  const baseTarget = pigs.length * 5000 + blocks.length * 450;
  return {
    id: 100 + safeWave,
    name: isBossWave ? `Endless Wave ${safeWave} (BOSS)` : `Endless Wave ${safeWave}`,
    biome,
    birds,
    slingshotPos: { x: 0, y: 0, z: 14 },
    fortressCenter: { x: 0, y: 0, z: -10.8 },
    starThresholds: [
      Math.round(baseTarget * 0.6),
      Math.round(baseTarget * 0.9),
      Math.round(baseTarget * 1.15),
    ],
    blocks,
    pigs,
    boulders,
    springs,
  };
}
