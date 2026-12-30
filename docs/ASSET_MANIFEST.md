# Asset Manifest — 3D Models (`.glb`) & Real Audio (`.ogg`/`.mp3`)

## Golden Rule: Visual `.glb` vs. Physics Colliders
To guarantee **zero tower jitter** in Rapier3D:
- **Visuals** are loaded from `public/models/*.glb` (sculpted via Tripo 3D or Blender MCP).
- **Physics Colliders** ALWAYS remain pure Rapier primitives (`Cuboid` for blocks/planks/TNT, `Ball` for birds/pigs/boulders).
- Every loader includes a clean procedural fallback mesh/silent audio buffer so the game remains 100% playable while assets are generated and swapped in.

---

## 1. 3D Models Checklist (`public/models/`)
**Export Standards (Blender / Tripo 3D):**
- Format: Binary glTF (`.glb`), embedded compressed textures (`1024x1024` max).
- Units: **1 unit = 1 meter**, `+Y` Up, `-Z` Forward (facing downrange toward fortress).
- Origin: **Center of mass** for spherical characters (birds, pigs, boulders); **exact geometric center** for blocks/crates; **base center** for slingshot & island props.
- Triangle budget: Characters `< 3,000 tris`, Slingshot `< 2,500 tris`, Blocks/Props `< 500 tris`.

| File Path | Asset | Target Diameter / Size | Notes |
| :--- | :--- | :--- | :--- |
| `models/slingshot_fork.glb` | Wooden Y-Fork | H `3.2m`, fork gap `1.3m` | Include two clear band anchor tips (`band_left`, `band_right`) |
| `models/bird_red.glb` | Red — Striker | `0.85m` sphere | Chunky round red bird, expressive brows, head tuft, short beak |
| `models/bird_yellow.glb` | Yellow — Dart | `0.80m` cone/wedge | Sleek triangular yellow aerodynamic bird |
| `models/bird_blue.glb` | Blue — Trio | `0.62m` sphere | Small cute round blue bird |
| `models/bird_black.glb` | Black — Boomer | `1.05m` sphere | Heavy round black bomb-bird with fuse crest on top |
| `models/bird_white.glb` | White — Dropper | `0.95m` ovoid | Plump cream/white egg-shaped bird |
| `models/bird_purple.glb` | Purple — Vortex | `0.95m` sphere | Stylized violet cosmic bird with swirling crest |
| `models/pig_grunt.glb` | Grunt Pig | `0.90m` sphere | Round green cheeky pig, prominent snout & tiny ears |
| `models/pig_helmet.glb` | Helmet Pig | `0.95m` sphere | Same style with dented metal soldier helmet |
| `models/pig_king.glb` | King Pig | `1.35m` sphere | Larger royal pig wearing golden jeweled crown |
| `models/prop_tnt.glb` | TNT Crate | `1.0m` cube | Red wooden crate with bold `TNT` plaque on all sides |
| `models/prop_egg.glb` | Explosive Egg | `0.55m` ovoid | Dropped by White Bird |
| `models/prop_boulder.glb` | Rolling Boulder | `1.4m` sphere | Faceted low-poly rock |

*(Note: Modular Wood/Glass/Stone blocks can either use shared stylized PBR texture maps on exact box dimensions so any plank length fits cleanly without stretching, OR modular `.glb` trims.)*

---

## 2. Real Audio Clips Checklist (`public/audio/`)
**Format Standards:** `.ogg` (preferred for seamless looping) or `.mp3`, mono for 3D spatial SFX, stereo for ambience/UI, normalized to `-1 dBFS`.

### Slingshot & Flight Wind
- `audio/sling_stretch_loop.ogg` — Elastic leather/rubber creak (loopable; pitch & gain tied to scroll power delta).
- `audio/sling_release.ogg` — Snappy twang + whoosh on RMB release.
- `audio/flight_wind_loop.ogg` — Smooth rushing wind loop *(gain & bandpass frequency scale dynamically with bird velocity!)*.

### Bird Voices & Mid-Air Power-Ups
- `audio/bird_launch_1.ogg`, `bird_launch_2.ogg` — Energetic battle cries on launch.
- `audio/power_sonic.ogg` — Bassy shockwave pulse (Red).
- `audio/power_dash.ogg` — Jet-like supersonic zoom (Yellow).
- `audio/power_split.ogg` — Crisp triple-pop chirp (Blue).
- `audio/power_bomb.ogg` — Deep demolition blast (Black).
- `audio/power_egg.ogg` — Whistle drop + blast (White).
- `audio/power_vortex.ogg` — Gravity hum + snap fling (Purple).

### Pig Reactions
- `audio/pig_oink_1.ogg`, `pig_oink_2.ogg` — Cheeky idle snorts.
- `audio/pig_panic.ogg` — Nervous squeal when structure shakes nearby.
- `audio/pig_hit.ogg` — Comical bruised grunt.
- `audio/pig_pop.ogg` — Satisfying cartoon smoke-pop + squeak on death.

### Materials & Environment
- `audio/wood_hit.ogg`, `audio/wood_break.ogg` — Hollow plank knock & splinter snap.
- `audio/glass_hit.ogg`, `audio/glass_shatter.ogg` — Tinkle & crisp shatter.
- `audio/stone_hit.ogg`, `audio/stone_break.ogg` — Heavy granite thud & crumble.
- `audio/tnt_explode.ogg` — Punchy chain-reaction explosion.
- `audio/island_ambience_loop.ogg` — Light breezy meadow/sky background loop.
- `audio/star_ding_1.ogg`, `star_ding_2.ogg`, `star_ding_3.ogg`, `level_win.ogg`, `level_fail.ogg` — Victory & UI cues.

### Recommended Free CC0 Sources / Generation
- **Kenney.nl Audio Packs** (Impact Sounds, UI Audio, RPG Audio — 100% CC0).
- **Freesound.org** (CC0 filter for wind rush, glass shatter, wood snap, rubber stretch).
- **ElevenLabs Sound Effects / Stability Audio** for bespoke quirky bird battle cries & pig squeals.
