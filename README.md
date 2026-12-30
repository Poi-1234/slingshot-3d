# Slingshot 3D

A 3D stylized physics-destruction game built with **Three.js**, **Rapier3D (WASM)**, and **TypeScript**, featuring:

- **Centered Behind-the-Fork Aiming:** Hold **Right-Click** + inverted mouse angles + **Scroll Wheel** (`W`/`S`) for Z pull tension, release to launch.
- **3D Aim Assist & Top-Right 2D Tactical Radar:** Exact ballistic trajectory arc, color-coded surface bullseye lock-on, ghost trail of your last shot, and overhead radar showing pigs hidden behind 3D walls.
- **6 Birds with 3D Mid-Air Powers** (`Left-Click` or `Space`): Red (360° Sonic Push), Yellow (Supersonic Dash), Blue (3D Triangle Split), Black (Shockwave Bomb + auto-fuse), White (Air-Drop Explosive Egg), Purple (3D Gravity Vortex).
- **8-Level Campaign across 4 Biomes** (Meadow, Desert, Frost, Volcano) with Rolling Boulders & Spring Bounce Pads.
- **Endless Procedural 3D Siege Mode** + **In-Game 3D Level Builder** with Play Test & JSON export.
- **Sculpted `.glb` 3D Models & 22 Spatial `.wav` Foley Audio Clips** (including velocity-modulated flight wind).

## Local Development
```bash
npm install
npm run dev
```

## Testing & Production Build
```bash
npm run typecheck
npm run test
npm run build
```
