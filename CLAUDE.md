# CLAUDE.md — Slingshot 3D Engineering Rules

Shared rulebook for **Claude Opus** and **Gemini** working on this repository. Always read `docs/GDD.md` and `docs/ASSET_MANIFEST.md` before major architectural changes.

## Tech Stack
- **Renderer:** `three` (TypeScript, strict mode) + `vite`
- **Physics:** `@dimforge/rapier3d-compat` (WASM)
- **Testing:** `vitest` (deterministic physics/ballistics unit tests) + Playwright (visual checks)
- **Assets:** `.glb` 3D models (`public/models/`) + `.ogg`/`.mp3` audio (`public/audio/`) with clean fallbacks.

## Non-Negotiable Physics & Architecture Invariants
1. **Fixed 60Hz Physics Timestep:** Never pass raw `requestAnimationFrame` delta into `world.step()`. Use a fixed `1 / 60` accumulator capped at `0.1s` max frame delta.
2. **Primitive Colliders Only:** Even when rendering detailed `.glb` meshes, Rapier colliders MUST be primitives (`Cuboid` for blocks/crates, `Ball` for birds/pigs/boulders). Never use trimeshes on dynamic tower blocks.
3. **Zero Pre-Shot Tower Collapse:**
   - All fortress blocks spawn **asleep** (`setSleeping(true)` or settled cleanly with low restitution `0.05` and high friction `0.75`).
   - Ignore collision damage during the initial settle grace window (`levelElapsed < 0.6s`).
4. **CCD on Projectiles:** Enable Continuous Collision Detection (`setCcdEnabled(true)`) on all launched birds, split birds, and dropped eggs so fast shots never tunnel through thin glass/wood planks.
5. **Exact Trajectory Match:** The 3D aim preview arc (`computeTrajectoryPoints`) MUST use the exact same gravity vector (`-9.81` or tuned `-18.0`), initial launch velocity formula, and linear damping as the launched Rapier rigid body.
6. **Memory & Disposal:** When unloading/restarting a level, explicitly free the Rapier `World` (`world.free()`) and dispose per-level Three.js geometries/materials/particles (keep cached `.glb` templates & decoded `AudioBuffer`s).

## Locked Controls Contract
- **Context Menu Disabled** on game canvas (`e.preventDefault()` on `contextmenu`).
- **Hold RMB:** Grab pouch at `0.55` default power; Mouse Move controls **inverted** Yaw (right → aim left) and Pitch (down → aim higher); Scroll Wheel adjusts power `0.10..1.00` (`W`/`S` backup).
- **Release RMB:** Launch bird.
- **LMB while holding RMB / `Esc`:** Cancel shot safely.
- **LMB / `Space` while flying:** Trigger bird mid-air power-up.
- **Idle LMB + Drag:** Orbit scout camera around fortress; holding RMB snaps back behind fork.

## Folder Structure
```text
src/
  core/       # GameApp, fixed-step loop, state machine, level progression
  physics/    # RapierWorld wrapper, collision impulse router, material profiles
  entities/   # Bird (6 types + powers), Pig (3 tiers), Block, TNT, Slingshot
  input/      # RMB+Scroll slingshot controller + idle orbit scout controller
  camera/     # 5-phase camera director (Intro, Aim, Chase, Impact, Reset)
  aim/        # Exact ballistic solver, 3D arc renderer, surface bullseye, ghost trail
  audio/      # Spatial Web Audio manager, dynamic flight wind loop, clip registry
  ui/         # Top-right 2D tactical radar canvas, HUD, level select, settings
  assets/     # GLTFLoader cache + graceful procedural fallback meshes
  levels/     # Pure data-driven JSON/TS blueprints for Levels 1–6
public/
  models/     # .glb assets (Tripo 3D / Blender MCP)
  audio/      # .ogg/.mp3 real sound clips
```

## Workflow & Verification
- Make small, atomic changes and verify every step:
  - `npm run typecheck` (must pass with 0 errors)
  - `npm run test` (ballistics, level stability, damage logic)
  - Live browser visual verification after rendering/UI changes.
