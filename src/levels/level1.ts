import type { LevelBlueprint } from '../core/types';

/**
 * Level 1 — Meadow Outpost
 * True 3D multi-wing fortress:
 * - Central 2-story wood & glass watchtower with an interior TNT crate
 * - Left stone bunker sheltering a Grunt Pig
 * - Right wood & glass lookout wing
 * - Hidden back-courtyard Grunt Pig + TNT crate (spotted via Top-Right Radar or Scout Orbit!)
 */
export const LEVEL_1: LevelBlueprint = {
  id: 1,
  name: 'Meadow Outpost',
  biome: 'meadow',
  birds: ['red', 'yellow', 'blue', 'black', 'red'],
  slingshotPos: { x: 0, y: 0, z: 14 },
  fortressCenter: { x: 0, y: 0, z: -10.5 },
  starThresholds: [18000, 32000, 44000],
  blocks: [
    // --- PART A: Central 2-Story Watchtower (center: x=0, z=-10) ---
    // 4 Ground Wood Pillars (height 2.4 -> y = 1.2, top = 2.4)
    { id: 'c_p1', material: 'wood', position: { x: -1.65, y: 1.2, z: -11.65 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'c_p2', material: 'wood', position: { x: 1.65, y: 1.2, z: -11.65 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'c_p3', material: 'wood', position: { x: -1.65, y: 1.2, z: -8.35 }, size: { x: 0.55, y: 2.4, z: 0.55 } },
    { id: 'c_p4', material: 'wood', position: { x: 1.65, y: 1.2, z: -8.35 }, size: { x: 0.55, y: 2.4, z: 0.55 } },

    // Interior TNT Core (ground floor center)
    { id: 'c_tnt', material: 'tnt', position: { x: 0, y: 0.5, z: -10 }, size: { x: 1.0, y: 1.0, z: 1.0 } },

    // Floor 1 Wood Deck (2 wide slabs, height 0.36 -> y = 2.58, top = 2.76)
    { id: 'c_deck_b', material: 'wood', position: { x: 0, y: 2.58, z: -11.0 }, size: { x: 4.1, y: 0.36, z: 1.9 } },
    { id: 'c_deck_f', material: 'wood', position: { x: 0, y: 2.58, z: -9.0 }, size: { x: 4.1, y: 0.36, z: 1.9 } },

    // Floor 2 Glass Observatory Pillars (height 2.0 -> y = 2.76 + 1.0 = 3.76, top = 4.76)
    { id: 'c_g1', material: 'glass', position: { x: -1.35, y: 3.76, z: -11.2 }, size: { x: 0.45, y: 2.0, z: 0.45 } },
    { id: 'c_g2', material: 'glass', position: { x: 1.35, y: 3.76, z: -11.2 }, size: { x: 0.45, y: 2.0, z: 0.45 } },
    { id: 'c_g3', material: 'glass', position: { x: -1.35, y: 3.76, z: -8.8 }, size: { x: 0.45, y: 2.0, z: 0.45 } },
    { id: 'c_g4', material: 'glass', position: { x: 1.35, y: 3.76, z: -8.8 }, size: { x: 0.45, y: 2.0, z: 0.45 } },

    // Front Glass Shield Pane on Floor 2
    { id: 'c_gfront', material: 'glass', position: { x: 0, y: 3.76, z: -8.8 }, size: { x: 2.1, y: 1.9, z: 0.25 } },

    // Floor 2 Roof Slab (height 0.36 -> y = 4.76 + 0.18 = 4.94, top = 5.12)
    { id: 'c_roof', material: 'wood', position: { x: 0, y: 4.94, z: -10.0 }, size: { x: 3.5, y: 0.36, z: 3.2 } },

    // --- PART B: Left Stone Bunker Wing (center: x=-4.8, z=-9.5) ---
    { id: 'l_s1', material: 'stone', position: { x: -5.8, y: 1.1, z: -9.5 }, size: { x: 0.6, y: 2.2, z: 2.4 } },
    { id: 'l_s2', material: 'stone', position: { x: -3.8, y: 1.1, z: -9.5 }, size: { x: 0.6, y: 2.2, z: 2.4 } },
    { id: 'l_roof', material: 'stone', position: { x: -4.8, y: 2.4, z: -9.5 }, size: { x: 2.8, y: 0.4, z: 2.6 } },

    // --- PART C: Right Wood & Glass Lookout Wing (center: x=+4.8, z=-9.5) ---
    { id: 'r_w1', material: 'wood', position: { x: 3.85, y: 1.1, z: -9.5 }, size: { x: 0.55, y: 2.2, z: 2.1 } },
    { id: 'r_w2', material: 'wood', position: { x: 5.75, y: 1.1, z: -9.5 }, size: { x: 0.55, y: 2.2, z: 2.1 } },
    { id: 'r_deck', material: 'wood', position: { x: 4.8, y: 2.38, z: -9.5 }, size: { x: 2.7, y: 0.36, z: 2.3 } },
    { id: 'r_g1', material: 'glass', position: { x: 4.0, y: 3.36, z: -9.5 }, size: { x: 0.4, y: 1.6, z: 0.4 } },
    { id: 'r_g2', material: 'glass', position: { x: 5.6, y: 3.36, z: -9.5 }, size: { x: 0.4, y: 1.6, z: 0.4 } },
    { id: 'r_groof', material: 'glass', position: { x: 4.8, y: 4.3, z: -9.5 }, size: { x: 2.2, y: 0.28, z: 1.6 } },

    // --- PART D: Hidden Back Courtyard (behind central tower, z=-14.2) ---
    { id: 'b_w1', material: 'wood', position: { x: -1.6, y: 0.9, z: -14.2 }, size: { x: 0.5, y: 1.8, z: 1.8 } },
    { id: 'b_w2', material: 'wood', position: { x: 1.6, y: 0.9, z: -14.2 }, size: { x: 0.5, y: 1.8, z: 1.8 } },
    { id: 'b_roof', material: 'wood', position: { x: 0, y: 1.98, z: -14.2 }, size: { x: 3.9, y: 0.36, z: 2.0 } },
    { id: 'b_tnt', material: 'tnt', position: { x: 1.1, y: 0.5, z: -13.0 }, size: { x: 0.95, y: 0.95, z: 0.95 } },
  ],
  pigs: [
    // Inside central glass observatory (Floor 2)
    { id: 'pig_center_mid', tier: 'grunt', position: { x: 0, y: 2.76 + 0.46, z: -10.0 } },
    // Commander Helmet Pig on top of central watchtower
    { id: 'pig_center_top', tier: 'helmet', position: { x: 0, y: 5.12 + 0.48, z: -10.0 } },
    // Sheltered inside left stone bunker
    { id: 'pig_left', tier: 'grunt', position: { x: -4.8, y: 0.46, z: -9.5 } },
    // Perched on right lookout wing
    { id: 'pig_right', tier: 'grunt', position: { x: 4.8, y: 2.56 + 0.46, z: -9.5 } },
    // Hidden behind central watchtower — spot him on the Top-Right Radar!
    { id: 'pig_back_hidden', tier: 'grunt', position: { x: -0.2, y: 0.46, z: -14.2 } },
  ],
};
