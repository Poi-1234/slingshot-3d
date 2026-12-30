# Slingshot 3D — Game Design Document (Locked v1)

## 1. High Concept
A stylized 3D physics-destruction game inspired by classic Angry Birds, built for desktop browser play (**Three.js + Rapier3D + TypeScript/Vite**). Players stand directly behind a centered 3D slingshot looking straight through the wooden Y-fork downrange at handcrafted 3D pig fortresses perched on floating islands.

---

## 2. Core Controls (Zero-Conflict Mouse + Keyboard Map)

| Action | Input | Behavior |
| :--- | :--- | :--- |
| **Grab & Aim** | **Hold Right-Click (RMB)** + **Move Mouse** | Snaps camera behind slingshot and grabs pouch at **55% default tension**. Inverted slingshot feel: pull mouse **right → aim left**, pull **down → aim higher** *(invert toggles available in Settings)*. |
| **Adjust Pull Power (Z)** | **Scroll Wheel Up / Down** *(while holding RMB)* | Adjusts launch power from **10% to 100%** (physically pulls pouch & rubber bands closer toward the camera). `W` / `S` keys act as a trackpad backup. |
| **Launch Bird** | **Release Right-Click** | Fires the bird through the fork along the locked trajectory. |
| **Mid-Air Power-Up** | **Left-Click** or **Space** *(while flying)* | Triggers the active bird's 3D special ability (once per shot). |
| **Cancel Shot Safely** | **Left-Click** or **Esc** *(while holding RMB)* | Relaxes the slingshot without wasting the bird. |
| **Scout 3D Fortress** | **Left-Click + Drag** *(while idle)* | Free-orbits camera around the fortress to inspect back walls & hidden pigs. Pressing RMB immediately snaps back behind the fork. |
| **Quick Restart / Skip** | **`R`** (restart level) / **Click or Space** (after impact) | Instant level reset or fast-forward slow rolling aftermath to the next bird. |

---

## 3. Camera Framing & 5-Phase Choreography
- **Default Aiming View:** Centered directly behind and slightly above the wooden Y-fork in the lower-center foreground, looking straight through the fork downrange toward the 3D fortress.
- **Phase 1 — Level Intro (2.5s):** Smooth drone orbit circling the 3D fortress and highlighting pigs before swooping behind the slingshot. *(Skippable with Click/Space.)*
- **Phase 2 — Aiming (Behind Fork):** Subtle FOV widen + light camera tension tremor above 85% pull power.
- **Phase 3 — Flight (Chase Cam):** Smoothly tracks behind/slightly above the flying bird with velocity feel.
- **Phase 4 — Impact (Hit-Stop + 3/4 Orbit):** Brief **40ms hit-stop** on heavy impacts (0.3s slow-mo on TNT/King Pig kills), swinging smoothly to an elevated 3/4 diorama angle to showcase the 3D collapse.
- **Phase 5 — Settle & Reset:** Waits until physics bodies settle (or 4s timeout / manual skip), awards pops & combos, then swooshes back to the slingshot.

---

## 4. 3D Aim Assist & Top-Right 2D Tactical Radar Minimap
### 3D Aim Assist
1. **Fading 3D Trajectory Arc:** Stylized glowing dots along the first ~65% of the ballistic path (full path optional in Casual assist mode).
2. **Surface-Projected Bullseye Ring:** Raycasted directly onto the exact 3D block face or ground where the bird will strike (**Gold/Green** = wood, glass, TNT, or pig; **Red** = heavy stone).
3. **Ghost Trail of Previous Shot:** Faint dotted curve of your last shot persists so you can fine-tune angles and scroll power.
4. **Soft Micro-Magnetism (3–5%):** Gentle stabilization near structural joints and TNT crates.

### Top-Right 2D Tactical Radar Minimap
- Clean minimalist overhead blueprint HUD in the top-right corner.
- Renders:
  - Fortress block footprint silhouettes (color-coded by material: cyan glass, tan wood, grey stone).
  - **All Pigs** (bright green icons — **always visible even when hidden behind 3D back walls!** Crown icon for King Pig).
  - **TNT Crates** (pulsing red/orange hazard markers).
  - **Live Aim Dot** (synchronized in real time with your 3D bullseye target) + slingshot direction cone.

---

## 5. Bird Roster & 3D Power-Ups (Fixed Queue Order per Level)

| # | Bird | Best Against | Mid-Air Power-Up (LMB / Space) |
| :-: | :--- | :--- | :--- |
| 1 | **Red — Striker** | All-rounder / tall towers | **360° Sonic Push Wave** — shoves nearby blocks outward to topple towers. |
| 2 | **Yellow — Dart** | Wood walls & interior pillars | **Supersonic Straight Dash** — boosts forward along current velocity vector to punch deep inside forts. |
| 3 | **Blue — Trio** | Glass domes & wide wings | **3D Triangle Split** — splits into 3 birds (left, right, upper) simultaneously. |
| 4 | **Black — Boomer** | Heavy stone & courtyards | **Spherical Shockwave Bomb** — instant blast mid-air (or 1.5s fuse after impact). |
| 5 | **White — Dropper** | Roofed fortresses & back pigs | **Air-Drop Explosive Egg** straight down while bird rockets upward/forward. |
| 6 | **Purple — Vortex** | Dense stone clusters | **Mini Gravity Well (1.5s)** — pulls nearby blocks inward, then flings them outward. |

---

## 6. Pigs, Materials & Destruction Physics
### Pigs (3 Tiers)
- **Grunt Pig:** Low HP, pops easily from falling wood or direct hits.
- **Helmet Pig:** Medium HP, resists light debris, vulnerable to heavy blocks/stone/direct hits.
- **King Pig:** High HP, larger body + golden crown, centerpiece target in boss forts.
- **Damage & Death:** Impulse-based (direct bird hit, crushing falling blocks, TNT blast, or rolling off the floating island). Damaged state displays bruised face + dizzy stars; fatal hit triggers squash-pop + cartoon smoke/star burst + floating `+5000` popup.

### Materials & Interactive Props
- **Glass / Ice:** Light, translucent cyan, low HP, shatters into sparkling shards.
- **Wood:** Medium weight & HP, cracks visually at <50% HP, splinters into flying planks.
- **Stone:** Heavy, high HP, absorbs normal birds; best defeated by Bomb/Vortex or undermining wooden supports.
- **TNT Crate:** Low HP trigger → huge radial physics blast + chain-reaction ignition of nearby TNT.
- **Rolling Boulder & Spring Pad:** Environmental puzzle props used in mid/late levels.

---

## 7. Audio Direction (Real `.ogg`/`.mp3` Clips + Spatial Web Audio)
- **Dynamic Flight Wind:** Looping wind audio whose volume and low-pass filter cutoff dynamically scale with the flying bird's live speed (`0 → maxSpeed`), dropping cleanly on impact.
- **Slingshot & Launch:** Rubber tension creak scaled to scroll power + crisp snap release + bird launch battle cry.
- **Building Collisions:** Velocity-scaled wood creak/snap, glass crack/shatter, stone grind/thud, and deep TNT boom.
- **Character Voices:** Idle pig snorts, nervous panic squeals when blocks crack nearby, bruised grunts, and comical pop SFX.

---

## 8. Campaign Structure & Scoring (v1 Scope)
- **6 Handcrafted 3D Levels** across floating diorama islands:
  1. *Meadow Outpost* (Wood + Glass intro tower, Red & Yellow birds)
  2. *Glass Conservatory* (Wide twin-wing glass fortress, introduces Blue Trio)
  3. *Courtyard Keep* (Stone perimeter with interior TNT & back-side pigs — showcases Radar Minimap & Black Boomer)
  4. *The Roofed Bunker* (Covered courtyard rewarding White Dropper egg-drops)
  5. *Twin Bridges* (Multi-tower domino chain with rolling boulders)
  6. *King's Citadel* (Multi-story mixed stone/wood/TNT boss fortress using the full roster including Purple Vortex)
- **Scoring & Stars:** Block damage/destruction points + `5,000` per pig + `10,000` per unused bird → **1, 2, or 3 Stars** saved in `localStorage`.

---

## 9. Build Milestones
1. **Milestone 1 — Playable Core Slice:** Three.js + Rapier3D engine, centered slingshot with dynamic elastic bands, inverted RMB + Mouse + Scroll aiming, 3D aim arc + bullseye, live 2D tactical radar minimap, Level 1 tower (Wood/Glass/Stone/TNT + Pigs), chase/impact camera, and `.glb` + audio loader architecture (with clean dev fallbacks).
2. **Milestone 2 — Custom `.glb` Models, Real Audio & All 6 Bird Powers:** Integrate Tripo 3D / Blender `.glb` characters & props, wire real `.ogg`/`.mp3` audio clips (including dynamic flight wind), implement all 6 mid-air powers, VFX particles, and damage/death animations.
3. **Milestone 3 — Full 6-Level Campaign & Polish:** Build Levels 2–6 across themed floating islands, level select screen, 1–3 star progression, ghost previous-shot trail, Settings menu (sensitivity, scroll step, invert toggles, audio sliders), and Playwright visual QA.
