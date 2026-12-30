import type { LevelBlueprint } from '../core/types';
import { LEVEL_1 } from './level1';

/**
 * Level 2 — Glass Conservatory (Sunny Meadow)
 * Wide twin-wing glass palace built to showcase Blue Trio's 3D Triangle Split!
 */
export const LEVEL_2: LevelBlueprint = {
  id: 2,
  name: 'Glass Conservatory',
  biome: 'meadow',
  birds: ['blue', 'blue', 'yellow', 'black', 'red'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -10.5 },
  starThresholds: [22000, 38000, 52000],
  blocks: [
    // Left Glass Pavilion (x = -4.2, z = -9.5)
    { id: 'l2_lg1', material: 'glass', position: { x: -5.4, y: 1.2, z: -10.7 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_lg2', material: 'glass', position: { x: -3.0, y: 1.2, z: -10.7 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_lg3', material: 'glass', position: { x: -5.4, y: 1.2, z: -8.3 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_lg4', material: 'glass', position: { x: -3.0, y: 1.2, z: -8.3 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_lroof', material: 'glass', position: { x: -4.2, y: 2.58, z: -9.5 }, size: { x: 3.1, y: 0.36, z: 3.0 } },
    { id: 'l2_lg5', material: 'glass', position: { x: -5.0, y: 3.66, z: -9.5 }, size: { x: 0.4, y: 1.8, z: 0.4 } },
    { id: 'l2_lg6', material: 'glass', position: { x: -3.4, y: 3.66, z: -9.5 }, size: { x: 0.4, y: 1.8, z: 0.4 } },
    { id: 'l2_ltop', material: 'wood', position: { x: -4.2, y: 4.74, z: -9.5 }, size: { x: 2.3, y: 0.36, z: 1.8 } },

    // Right Glass Pavilion (x = +4.2, z = -9.5)
    { id: 'l2_rg1', material: 'glass', position: { x: 3.0, y: 1.2, z: -10.7 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_rg2', material: 'glass', position: { x: 5.4, y: 1.2, z: -10.7 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_rg3', material: 'glass', position: { x: 3.0, y: 1.2, z: -8.3 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_rg4', material: 'glass', position: { x: 5.4, y: 1.2, z: -8.3 }, size: { x: 0.45, y: 2.4, z: 0.45 } },
    { id: 'l2_rroof', material: 'glass', position: { x: 4.2, y: 2.58, z: -9.5 }, size: { x: 3.1, y: 0.36, z: 3.0 } },
    { id: 'l2_rg5', material: 'glass', position: { x: 3.4, y: 3.66, z: -9.5 }, size: { x: 0.4, y: 1.8, z: 0.4 } },
    { id: 'l2_rg6', material: 'glass', position: { x: 5.0, y: 3.66, z: -9.5 }, size: { x: 0.4, y: 1.8, z: 0.4 } },
    { id: 'l2_rtop', material: 'wood', position: { x: 4.2, y: 4.74, z: -9.5 }, size: { x: 2.3, y: 0.36, z: 1.8 } },

    // Center Skybridge & Glass Wall (x = 0, z = -10.5)
    { id: 'l2_cw1', material: 'wood', position: { x: -1.3, y: 1.2, z: -11.5 }, size: { x: 0.55, y: 2.4, z: 2.2 } },
    { id: 'l2_cw2', material: 'wood', position: { x: 1.3, y: 1.2, z: -11.5 }, size: { x: 0.55, y: 2.4, z: 2.2 } },
    { id: 'l2_cdeck', material: 'glass', position: { x: 0, y: 2.58, z: -11.5 }, size: { x: 3.5, y: 0.36, z: 2.5 } },
    { id: 'l2_ctnt', material: 'tnt', position: { x: 0, y: 0.5, z: -11.5 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Front Glass Shield Wall
    { id: 'l2_shield_l', material: 'glass', position: { x: -1.8, y: 1.1, z: -6.8 }, size: { x: 2.4, y: 2.2, z: 0.35 } },
    { id: 'l2_shield_r', material: 'glass', position: { x: 1.8, y: 1.1, z: -6.8 }, size: { x: 2.4, y: 2.2, z: 0.35 } },
  ],
  pigs: [
    { id: 'l2_p1', tier: 'grunt', position: { x: -4.2, y: 0.46, z: -9.5 } },
    { id: 'l2_p2', tier: 'grunt', position: { x: -4.2, y: 2.76 + 0.46, z: -9.5 } },
    { id: 'l2_p3', tier: 'grunt', position: { x: 4.2, y: 0.46, z: -9.5 } },
    { id: 'l2_p4', tier: 'grunt', position: { x: 4.2, y: 2.76 + 0.46, z: -9.5 } },
    { id: 'l2_p5', tier: 'helmet', position: { x: 0, y: 2.76 + 0.48, z: -11.5 } },
  ],
};

/**
 * Level 3 — Courtyard Keep (Desert Canyon)
 * Armored stone outer walls protecting an inner TNT courtyard & back-side pigs.
 * Rewards lobbing Black Boomer over the front wall or using Radar to snipe corners!
 */
export const LEVEL_3: LevelBlueprint = {
  id: 3,
  name: 'Courtyard Keep',
  biome: 'desert',
  birds: ['black', 'yellow', 'black', 'white', 'red'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -11.0 },
  starThresholds: [26000, 42000, 56000],
  blocks: [
    // Front Stone Bastion Wall (z = -7.6)
    { id: 'l3_fs1', material: 'stone', position: { x: -3.2, y: 1.5, z: -7.6 }, size: { x: 2.4, y: 3.0, z: 0.8 } },
    { id: 'l3_fs2', material: 'stone', position: { x: 3.2, y: 1.5, z: -7.6 }, size: { x: 2.4, y: 3.0, z: 0.8 } },
    { id: 'l3_fwood', material: 'wood', position: { x: 0, y: 1.2, z: -7.6 }, size: { x: 3.6, y: 2.4, z: 0.65 } },

    // Side Stone Walls
    { id: 'l3_ls', material: 'stone', position: { x: -4.8, y: 1.4, z: -11.0 }, size: { x: 0.8, y: 2.8, z: 5.2 } },
    { id: 'l3_rs', material: 'stone', position: { x: 4.8, y: 1.4, z: -11.0 }, size: { x: 0.8, y: 2.8, z: 5.2 } },

    // Inner Wooden Keep & Courtyard TNT
    { id: 'l3_tnt1', material: 'tnt', position: { x: -1.8, y: 0.5, z: -10.5 }, size: { x: 1.0, y: 1.0, z: 1.0 } },
    { id: 'l3_tnt2', material: 'tnt', position: { x: 1.8, y: 0.5, z: -10.5 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Back Keep Tower (z = -14.2)
    { id: 'l3_bp1', material: 'stone', position: { x: -2.2, y: 1.4, z: -14.2 }, size: { x: 0.7, y: 2.8, z: 2.0 } },
    { id: 'l3_bp2', material: 'stone', position: { x: 2.2, y: 1.4, z: -14.2 }, size: { x: 0.7, y: 2.8, z: 2.0 } },
    { id: 'l3_bdeck', material: 'stone', position: { x: 0, y: 3.0, z: -14.2 }, size: { x: 5.6, y: 0.4, z: 2.4 } },
    { id: 'l3_bw1', material: 'wood', position: { x: -1.6, y: 4.2, z: -14.2 }, size: { x: 0.5, y: 2.0, z: 1.6 } },
    { id: 'l3_bw2', material: 'wood', position: { x: 1.6, y: 4.2, z: -14.2 }, size: { x: 0.5, y: 2.0, z: 1.6 } },
    { id: 'l3_broof', material: 'wood', position: { x: 0, y: 5.38, z: -14.2 }, size: { x: 4.2, y: 0.36, z: 2.0 } },
  ],
  pigs: [
    { id: 'l3_p1', tier: 'grunt', position: { x: 0, y: 0.46, z: -10.5 } },
    { id: 'l3_p2', tier: 'helmet', position: { x: -3.2, y: 3.0 + 0.48, z: -7.6 } },
    { id: 'l3_p3', tier: 'helmet', position: { x: 3.2, y: 3.0 + 0.48, z: -7.6 } },
    { id: 'l3_p4', tier: 'grunt', position: { x: 0, y: 0.46, z: -14.2 } },
    { id: 'l3_p5', tier: 'helmet', position: { x: 0, y: 3.2 + 0.48, z: -14.2 } },
  ],
};

/**
 * Level 4 — The Roofed Bunker (Desert Canyon)
 * High armored roofed fortresses designed for White Dropper's Air-Drop Explosive Egg!
 */
export const LEVEL_4: LevelBlueprint = {
  id: 4,
  name: 'The Roofed Bunker',
  biome: 'desert',
  birds: ['white', 'white', 'yellow', 'black', 'purple'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -10.5 },
  starThresholds: [26000, 44000, 58000],
  blocks: [
    // Front Bunker with skylight glass roof (drop an egg right through!)
    { id: 'l4_fw1', material: 'stone', position: { x: -2.4, y: 1.4, z: -8.2 }, size: { x: 0.7, y: 2.8, z: 2.6 } },
    { id: 'l4_fw2', material: 'stone', position: { x: 2.4, y: 1.4, z: -8.2 }, size: { x: 0.7, y: 2.8, z: 2.6 } },
    { id: 'l4_fshield', material: 'stone', position: { x: 0, y: 1.2, z: -6.8 }, size: { x: 3.8, y: 2.4, z: 0.6 } },
    { id: 'l4_froof', material: 'glass', position: { x: 0, y: 2.98, z: -8.2 }, size: { x: 5.6, y: 0.36, z: 2.8 } },
    { id: 'l4_ftnt', material: 'tnt', position: { x: 1.1, y: 0.5, z: -8.2 }, size: { x: 0.95, y: 0.95, z: 0.95 } },

    // Rear Tall Watchtower (White Bird's upward boost hits this right after dropping egg!)
    { id: 'l4_rw1', material: 'wood', position: { x: -1.6, y: 1.5, z: -13.5 }, size: { x: 0.6, y: 3.0, z: 2.2 } },
    { id: 'l4_rw2', material: 'wood', position: { x: 1.6, y: 1.5, z: -13.5 }, size: { x: 0.6, y: 3.0, z: 2.2 } },
    { id: 'l4_rdeck1', material: 'wood', position: { x: 0, y: 3.18, z: -13.5 }, size: { x: 4.2, y: 0.36, z: 2.4 } },
    { id: 'l4_rw3', material: 'wood', position: { x: -1.4, y: 4.46, z: -13.5 }, size: { x: 0.55, y: 2.2, z: 1.8 } },
    { id: 'l4_rw4', material: 'wood', position: { x: 1.4, y: 4.46, z: -13.5 }, size: { x: 0.55, y: 2.2, z: 1.8 } },
    { id: 'l4_rdeck2', material: 'wood', position: { x: 0, y: 5.74, z: -13.5 }, size: { x: 3.8, y: 0.36, z: 2.0 } },

    // Side Ammo Sheds
    { id: 'l4_sw1', material: 'wood', position: { x: -5.4, y: 1.1, z: -11.5 }, size: { x: 0.5, y: 2.2, z: 2.2 } },
    { id: 'l4_sw2', material: 'wood', position: { x: -3.6, y: 1.1, z: -11.5 }, size: { x: 0.5, y: 2.2, z: 2.2 } },
    { id: 'l4_sroof', material: 'glass', position: { x: -4.5, y: 2.38, z: -11.5 }, size: { x: 2.6, y: 0.36, z: 2.4 } },

    { id: 'l4_ew1', material: 'wood', position: { x: 3.6, y: 1.1, z: -11.5 }, size: { x: 0.5, y: 2.2, z: 2.2 } },
    { id: 'l4_ew2', material: 'wood', position: { x: 5.4, y: 1.1, z: -11.5 }, size: { x: 0.5, y: 2.2, z: -2.2 * -1 } },
    { id: 'l4_eroof', material: 'glass', position: { x: 4.5, y: 2.38, z: -11.5 }, size: { x: 2.6, y: 0.36, z: 2.4 } },
  ],
  pigs: [
    { id: 'l4_p1', tier: 'helmet', position: { x: -0.7, y: 0.48, z: -8.2 } },
    { id: 'l4_p2', tier: 'grunt', position: { x: 0, y: 3.36 + 0.46, z: -13.5 } },
    { id: 'l4_p3', tier: 'helmet', position: { x: 0, y: 5.92 + 0.48, z: -13.5 } },
    { id: 'l4_p4', tier: 'grunt', position: { x: -4.5, y: 0.46, z: -11.5 } },
    { id: 'l4_p5', tier: 'grunt', position: { x: 4.5, y: 0.46, z: -11.5 } },
  ],
};

/**
 * Level 5 — Frost Spire (Frosty Peaks)
 * Twin frozen towers connected by an icy sky-bridge — debuts Purple Vortex!
 */
export const LEVEL_5: LevelBlueprint = {
  id: 5,
  name: 'Frost Spire',
  biome: 'frost',
  birds: ['purple', 'blue', 'yellow', 'white', 'black'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -11.0 },
  starThresholds: [28000, 46000, 62000],
  blocks: [
    // Left Ice-and-Stone Spire (x = -3.8, z = -10.5)
    { id: 'l5_ls1', material: 'stone', position: { x: -4.9, y: 1.4, z: -10.5 }, size: { x: 0.65, y: 2.8, z: 2.4 } },
    { id: 'l5_ls2', material: 'stone', position: { x: -2.7, y: 1.4, z: -10.5 }, size: { x: 0.65, y: 2.8, z: 2.4 } },
    { id: 'l5_ld1', material: 'wood', position: { x: -3.8, y: 2.98, z: -10.5 }, size: { x: 3.1, y: 0.36, z: 2.6 } },
    { id: 'l5_lg1', material: 'glass', position: { x: -4.7, y: 4.26, z: -10.5 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l5_lg2', material: 'glass', position: { x: -2.9, y: 4.26, z: -10.5 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l5_ld2', material: 'glass', position: { x: -3.8, y: 5.54, z: -10.5 }, size: { x: 2.9, y: 0.36, z: 2.2 } },

    // Right Ice-and-Stone Spire (x = +3.8, z = -10.5)
    { id: 'l5_rs1', material: 'stone', position: { x: 2.7, y: 1.4, z: -10.5 }, size: { x: 0.65, y: 2.8, z: 2.4 } },
    { id: 'l5_rs2', material: 'stone', position: { x: 4.9, y: 1.4, z: -10.5 }, size: { x: 0.65, y: 2.8, z: 2.4 } },
    { id: 'l5_rd1', material: 'wood', position: { x: 3.8, y: 2.98, z: -10.5 }, size: { x: 3.1, y: 0.36, z: 2.6 } },
    { id: 'l5_rg1', material: 'glass', position: { x: 2.9, y: 4.26, z: -10.5 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l5_rg2', material: 'glass', position: { x: 4.7, y: 4.26, z: -10.5 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l5_rd2', material: 'glass', position: { x: 3.8, y: 5.54, z: -10.5 }, size: { x: 2.9, y: 0.36, z: 2.2 } },

    // Connecting Skybridge (spans between spires at y = 3.34)
    { id: 'l5_bridge', material: 'wood', position: { x: 0, y: 3.34, z: -10.5 }, size: { x: 5.0, y: 0.36, z: 1.9 } },
    { id: 'l5_btnt', material: 'tnt', position: { x: 0, y: 3.52 + 0.5, z: -10.5 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Rear Frozen Shrine
    { id: 'l5_bg1', material: 'glass', position: { x: -1.4, y: 1.2, z: -14.8 }, size: { x: 0.5, y: 2.4, z: 1.8 } },
    { id: 'l5_bg2', material: 'glass', position: { x: 1.4, y: 1.2, z: -14.8 }, size: { x: 0.5, y: 2.4, z: 1.8 } },
    { id: 'l5_broof', material: 'stone', position: { x: 0, y: 2.58, z: -14.8 }, size: { x: 3.6, y: 0.36, z: 2.0 } },
  ],
  pigs: [
    { id: 'l5_p1', tier: 'grunt', position: { x: -3.8, y: 0.46, z: -10.5 } },
    { id: 'l5_p2', tier: 'helmet', position: { x: -3.8, y: 3.16 + 0.48, z: -10.5 } },
    { id: 'l5_p3', tier: 'grunt', position: { x: 3.8, y: 0.46, z: -10.5 } },
    { id: 'l5_p4', tier: 'helmet', position: { x: 3.8, y: 3.16 + 0.48, z: -10.5 } },
    { id: 'l5_p5', tier: 'grunt', position: { x: 0, y: 0.46, z: -10.5 } },
    { id: 'l5_p6', tier: 'helmet', position: { x: 0, y: 0.48, z: -14.8 } },
  ],
};

/**
 * Level 6 — King's Citadel (Volcano Citadel)
 * Boss fortress! Full 6-bird roster vs. King Pig + Helmet Guards + chain TNT!
 */
export const LEVEL_6: LevelBlueprint = {
  id: 6,
  name: "King's Citadel",
  biome: 'volcano',
  birds: ['purple', 'white', 'black', 'yellow', 'blue', 'red'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -11.0 },
  starThresholds: [36000, 56000, 74000],
  blocks: [
    // Central Royal Keep (King Pig Throne Room)
    { id: 'l6_kp1', material: 'stone', position: { x: -2.2, y: 1.5, z: -12.6 }, size: { x: 0.7, y: 3.0, z: 0.7 } },
    { id: 'l6_kp2', material: 'stone', position: { x: 2.2, y: 1.5, z: -12.6 }, size: { x: 0.7, y: 3.0, z: 0.7 } },
    { id: 'l6_kp3', material: 'stone', position: { x: -2.2, y: 1.5, z: -9.0 }, size: { x: 0.7, y: 3.0, z: 0.7 } },
    { id: 'l6_kp4', material: 'stone', position: { x: 2.2, y: 1.5, z: -9.0 }, size: { x: 0.7, y: 3.0, z: 0.7 } },

    { id: 'l6_kdeck_b', material: 'stone', position: { x: 0, y: 3.2, z: -11.8 }, size: { x: 5.4, y: 0.4, z: 2.1 } },
    { id: 'l6_kdeck_f', material: 'stone', position: { x: 0, y: 3.2, z: -9.6 }, size: { x: 5.4, y: 0.4, z: 2.1 } },

    // Upper Throne Canopy
    { id: 'l6_kw1', material: 'wood', position: { x: -1.8, y: 4.6, z: -12.0 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'l6_kw2', material: 'wood', position: { x: 1.8, y: 4.6, z: -12.0 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'l6_kw3', material: 'wood', position: { x: -1.8, y: 4.6, z: -9.4 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'l6_kw4', material: 'wood', position: { x: 1.8, y: 4.6, z: -9.4 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'l6_kroof', material: 'wood', position: { x: 0, y: 5.98, z: -10.7 }, size: { x: 4.6, y: 0.36, z: 3.4 } },

    // Ground-floor Royal Vault TNT
    { id: 'l6_tnt_c', material: 'tnt', position: { x: 0, y: 0.5, z: -10.8 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Left Obsidian Guard Tower
    { id: 'l6_ls1', material: 'stone', position: { x: -6.2, y: 1.3, z: -10.5 }, size: { x: 0.6, y: 2.6, z: 2.4 } },
    { id: 'l6_ls2', material: 'stone', position: { x: -4.2, y: 1.3, z: -10.5 }, size: { x: 0.6, y: 2.6, z: 2.4 } },
    { id: 'l6_ld1', material: 'wood', position: { x: -5.2, y: 2.78, z: -10.5 }, size: { x: 2.8, y: 0.36, z: 2.6 } },
    { id: 'l6_ltnt', material: 'tnt', position: { x: -5.2, y: 0.5, z: -10.5 }, size: { x: 0.95, y: 0.95, z: 0.95 } },

    // Right Obsidian Guard Tower
    { id: 'l6_rs1', material: 'stone', position: { x: 4.2, y: 1.3, z: -10.5 }, size: { x: 0.6, y: 2.6, z: 2.4 } },
    { id: 'l6_rs2', material: 'stone', position: { x: 6.2, y: 1.3, z: -10.5 }, size: { x: 0.6, y: 2.6, z: 2.4 } },
    { id: 'l6_rd1', material: 'wood', position: { x: 5.2, y: 2.78, z: -10.5 }, size: { x: 2.8, y: 0.36, z: 2.6 } },
    { id: 'l6_rtnt', material: 'tnt', position: { x: 5.2, y: 0.5, z: -10.5 }, size: { x: 0.95, y: 0.95, z: 0.95 } },

    // Front Glass Gates
    { id: 'l6_fg1', material: 'glass', position: { x: 0, y: 1.3, z: -7.2 }, size: { x: 4.6, y: 2.6, z: 0.35 } },

    // Back Hidden Bunker
    { id: 'l6_bw1', material: 'wood', position: { x: -1.5, y: 1.0, z: -15.4 }, size: { x: 0.55, y: 2.0, z: 1.8 } },
    { id: 'l6_bw2', material: 'wood', position: { x: 1.5, y: 1.0, z: -15.4 }, size: { x: 0.55, y: 2.0, z: 1.8 } },
    { id: 'l6_broof', material: 'stone', position: { x: 0, y: 2.18, z: -15.4 }, size: { x: 3.8, y: 0.36, z: 2.0 } },
  ],
  pigs: [
    // THE KING PIG inside the upper royal throne room!
    { id: 'l6_king', tier: 'king', position: { x: 0, y: 3.4 + 0.68, z: -10.7 } },
    // Flanking Helmet Guards
    { id: 'l6_g1', tier: 'helmet', position: { x: -5.2, y: 2.96 + 0.48, z: -10.5 } },
    { id: 'l6_g2', tier: 'helmet', position: { x: 5.2, y: 2.96 + 0.48, z: -10.5 } },
    { id: 'l6_g3', tier: 'grunt', position: { x: -1.1, y: 0.46, z: -10.8 } },
    { id: 'l6_g4', tier: 'grunt', position: { x: 1.1, y: 0.46, z: -10.8 } },
    // Hidden royal rear guard
    { id: 'l6_g5', tier: 'helmet', position: { x: 0, y: 0.48, z: -15.4 } },
  ],
};

/**
 * Level 7 — Boulder Canyon (Desert Canyon)
 * Twin elevated wooden towers hold massive Rolling Boulders poised above
 * armored canyon pig huts & TNT crates. Knock out the supports for an avalanche!
 */
export const LEVEL_7: LevelBlueprint = {
  id: 7,
  name: 'Boulder Canyon',
  biome: 'desert',
  birds: ['yellow', 'red', 'black', 'purple', 'white'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -11.0 },
  starThresholds: [30000, 48000, 64000],
  blocks: [
    // Left Boulder Perch Tower (x = -4.5, z = -10.5 -> deck top = 3.56)
    { id: 'l7_lw1', material: 'wood', position: { x: -5.4, y: 1.6, z: -10.5 }, size: { x: 0.55, y: 3.2, z: 2.0 } },
    { id: 'l7_lw2', material: 'wood', position: { x: -3.6, y: 1.6, z: -10.5 }, size: { x: 0.55, y: 3.2, z: 2.0 } },
    { id: 'l7_ldeck', material: 'wood', position: { x: -4.5, y: 3.38, z: -10.5 }, size: { x: 2.8, y: 0.36, z: 2.4 } },

    // Right Boulder Perch Tower (x = +4.5, z = -10.5 -> deck top = 3.56)
    { id: 'l7_rw1', material: 'wood', position: { x: 3.6, y: 1.6, z: -10.5 }, size: { x: 0.55, y: 3.2, z: 2.0 } },
    { id: 'l7_rw2', material: 'wood', position: { x: 5.4, y: 1.6, z: -10.5 }, size: { x: 0.55, y: 3.2, z: 2.0 } },
    { id: 'l7_rdeck', material: 'wood', position: { x: 4.5, y: 3.38, z: -10.5 }, size: { x: 2.8, y: 0.36, z: 2.4 } },

    // Central Canyon Village & TNT Core
    { id: 'l7_cs1', material: 'stone', position: { x: -1.6, y: 1.1, z: -11.0 }, size: { x: 0.55, y: 2.2, z: 2.4 } },
    { id: 'l7_cs2', material: 'stone', position: { x: 1.6, y: 1.1, z: -11.0 }, size: { x: 0.55, y: 2.2, z: 2.4 } },
    { id: 'l7_croof', material: 'glass', position: { x: 0, y: 2.38, z: -11.0 }, size: { x: 4.0, y: 0.36, z: 2.6 } },
    { id: 'l7_tnt', material: 'tnt', position: { x: 0, y: 0.5, z: -11.0 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Rear Canyon Bunkers
    { id: 'l7_bw1', material: 'wood', position: { x: -2.6, y: 1.0, z: -14.8 }, size: { x: 0.55, y: 2.0, z: 1.8 } },
    { id: 'l7_bw2', material: 'wood', position: { x: 2.6, y: 1.0, z: -14.8 }, size: { x: 0.55, y: 2.0, z: 1.8 } },
    { id: 'l7_broof', material: 'wood', position: { x: 0, y: 2.18, z: -14.8 }, size: { x: 6.0, y: 0.36, z: 2.0 } },
  ],
  boulders: [
    { id: 'l7_boulder_l', position: { x: -4.5, y: 3.56 + 0.92, z: -10.5 }, radius: 0.92 },
    { id: 'l7_boulder_r', position: { x: 4.5, y: 3.56 + 0.92, z: -10.5 }, radius: 0.92 },
  ],
  pigs: [
    { id: 'l7_p1', tier: 'grunt', position: { x: -4.5, y: 0.46, z: -10.5 } },
    { id: 'l7_p2', tier: 'grunt', position: { x: 4.5, y: 0.46, z: -10.5 } },
    { id: 'l7_p3', tier: 'helmet', position: { x: 0, y: 2.56 + 0.48, z: -11.0 } },
    { id: 'l7_p4', tier: 'grunt', position: { x: -1.1, y: 0.46, z: -14.8 } },
    { id: 'l7_p5', tier: 'helmet', position: { x: 1.1, y: 0.48, z: -14.8 } },
  ],
};

/**
 * Level 8 — Bounce Citadel (Frosty Peaks)
 * Towering armored stone Great Wall with twin Spring Bounce Pads right in front!
 * Aim low onto the glowing pink Spring Pads to rocket over the wall into the inner palace!
 */
export const LEVEL_8: LevelBlueprint = {
  id: 8,
  name: 'Bounce Citadel',
  biome: 'frost',
  birds: ['black', 'white', 'blue', 'purple', 'yellow', 'red'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -11.5 },
  starThresholds: [38000, 58000, 76000],
  blocks: [
    // Massive Front Great Wall (z = -6.8, height 4.6m)
    { id: 'l8_gw1', material: 'stone', position: { x: -3.4, y: 2.3, z: -6.8 }, size: { x: 2.8, y: 4.6, z: 1.0 } },
    { id: 'l8_gw2', material: 'stone', position: { x: 0, y: 2.3, z: -6.8 }, size: { x: 3.6, y: 4.6, z: 1.0 } },
    { id: 'l8_gw3', material: 'stone', position: { x: 3.4, y: 2.3, z: -6.8 }, size: { x: 2.8, y: 4.6, z: 1.0 } },

    // Inner Ice Courtyard Palace (hidden directly behind the Great Wall!)
    { id: 'l8_ig1', material: 'glass', position: { x: -2.6, y: 1.4, z: -12.0 }, size: { x: 0.55, y: 2.8, z: 2.4 } },
    { id: 'l8_ig2', material: 'glass', position: { x: 2.6, y: 1.4, z: -12.0 }, size: { x: 0.55, y: 2.8, z: 2.4 } },
    { id: 'l8_ideck', material: 'glass', position: { x: 0, y: 2.98, z: -12.0 }, size: { x: 6.0, y: 0.36, z: 2.8 } },
    { id: 'l8_iw1', material: 'wood', position: { x: -1.8, y: 4.26, z: -12.0 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l8_iw2', material: 'wood', position: { x: 1.8, y: 4.26, z: -12.0 }, size: { x: 0.5, y: 2.2, z: 2.0 } },
    { id: 'l8_iroof', material: 'glass', position: { x: 0, y: 5.54, z: -12.0 }, size: { x: 4.4, y: 0.36, z: 2.4 } },

    // Inner Courtyard TNT Vault
    { id: 'l8_tnt1', material: 'tnt', position: { x: -1.1, y: 0.5, z: -10.0 }, size: { x: 1.0, y: 1.0, z: 1.0 } },
    { id: 'l8_tnt2', material: 'tnt', position: { x: 1.1, y: 0.5, z: -10.0 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Back Lookout Shelf with Perched Boulder
    { id: 'l8_bw1', material: 'wood', position: { x: -1.2, y: 1.5, z: -15.6 }, size: { x: 0.55, y: 3.0, z: 1.8 } },
    { id: 'l8_bw2', material: 'wood', position: { x: 1.2, y: 1.5, z: -15.6 }, size: { x: 0.55, y: 3.0, z: 1.8 } },
    { id: 'l8_bdeck', material: 'wood', position: { x: 0, y: 3.18, z: -15.6 }, size: { x: 3.2, y: 0.36, z: 2.0 } },
  ],
  springs: [
    { id: 'l8_spring_l', position: { x: -2.4, y: 0, z: -2.5 }, bounceVelocity: { x: 1.5, y: 14.8, z: -6.4 } },
    { id: 'l8_spring_r', position: { x: 2.4, y: 0, z: -2.5 }, bounceVelocity: { x: -1.5, y: 14.8, z: -6.4 } },
  ],
  boulders: [
    { id: 'l8_boulder_back', position: { x: 0, y: 3.36 + 0.9, z: -15.6 }, radius: 0.9 },
  ],
  pigs: [
    { id: 'l8_king', tier: 'king', position: { x: 0, y: 3.16 + 0.68, z: -12.0 } },
    { id: 'l8_p1', tier: 'helmet', position: { x: 0, y: 0.48, z: -12.0 } },
    { id: 'l8_p2', tier: 'grunt', position: { x: -3.8, y: 0.46, z: -11.2 } },
    { id: 'l8_p3', tier: 'grunt', position: { x: 3.8, y: 0.46, z: -11.2 } },
    { id: 'l8_p4', tier: 'helmet', position: { x: 0, y: 0.48, z: -15.6 } },
  ],
};

export const CAMPAIGN_LEVELS: LevelBlueprint[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6,
  LEVEL_7,
  LEVEL_8,
];
