# Engine Comparison: LittleJS vs Canvas2D vs Phaser 3

This document covers **technical** differences only.

---

## Summary Table

| Feature | Vanilla Canvas2D | LittleJS | Phaser 3 |
|---|---|---|---|
| **Renderer** | Canvas2D only | WebGL2 + Canvas2D hybrid | WebGL (PixiJS-based) + Canvas fallback |
| **Game loop** | Manual rAF | Built-in, fixed 60 fps | Built-in, configurable |
| **Physics** | None built-in | AABB arcade + Box2D plugin | Arcade + Matter.js + Impact |
| **Sprites** | Manual drawImage | EngineObject + tile sheets | Sprites, groups, tweens |
| **Particles** | None built-in | ParticleEmitter (native) | Particle systems (plugin-based) |
| **Tilemaps** | None built-in | TileLayer / TileCollisionLayer | Tilemaps with Tiled editor support |
| **Sound** | Web Audio API manually | ZzFX (procedural) + file Sound | Phaser.Sound (file-based) |
| **Input** | Manual addEventListener | Unified KB/Mouse/Gamepad/Touch API | Unified KB/Mouse/Gamepad/Touch |
| **Camera** | Manual ctx.translate | cameraPos / cameraScale globals | Phaser.Cameras system |
| **Scene system** | None | None (single context) | Scene Manager |
| **Pathfinding** | None | A\* plugin | None built-in |
| **Post-processing** | None | Shadertoy-style GLSL shaders | Phaser FX pipeline |
| **Tiled editor** | None | JSON import (basic) | Full Tiled integration |
| **TypeScript** | Manual types | Built-in typings | Built-in typings |
| **Bundle size** | 0 KB | ~25 KB (min+gzip) | ~1 MB (tree-shaken min) |
| **Build required** | No | Vite recommended | Vite required |
| **npm package** | No | `littlejsengine` | `phaser` |

---

## LittleJS Advantages over Canvas2D

### Performance
- **WebGL2 sprite batching** — hundreds/thousands of sprites rendered in a single draw call vs Canvas2D which issues one draw call per sprite.
- **GPU-accelerated particles** — particle emitters use additive blending natively on GPU; Canvas2D blending modes are CPU-composited.
- **Offscreen canvas caching for tilemaps** — `TileLayer` renders once to an offscreen canvas and redraws only dirty tiles, vs re-drawing the entire tilemap every frame.
- The Canvas2D fallback is still available (set `glEnable = false`) for environments without WebGL.

### Physics
- **Built-in AABB arcade physics** with tile collision detection and raycasting — implementing this from scratch in Canvas2D takes 200–500 lines and is error-prone (tunneling, corner cases).
- **Gravity, damping, friction, restitution** are all first-class per-object properties.
- **Raycasting** against tilemaps for line-of-sight, projectile hit detection, etc.

### Object lifecycle management
- `EngineObject` auto-registers to the engine's object list and is auto-updated/rendered every frame — no need to maintain your own `entities` array or call `update(entity)` manually.
- `destroy()` auto-cleans children and removes from engine — no dangling references.
- Parent/child hierarchy with local transforms is built-in — attaching a weapon to a player, particles to an enemy, etc.

### Input
- `keyWasPressed` / `keyWasReleased` are frame-exact (reset each frame automatically) — building this correctly in Canvas2D requires manual tracking of previous frame state.
- Gamepad support, including analog sticks, is unified with keyboard/mouse behind the same API.
- Mobile on-screen gamepad out of the box (`touchGamepadEnable = true`).

### Sound
- **ZzFX** generates sounds procedurally with no audio files — bundle stays at 0 extra bytes for basic SFX.
- **Spatial audio** (distance + pan) built in to every `Sound.play(pos)` call.
- `setSoundEnable()` globally mutes without stopping and restarting audio sources.

### Developer tools
- Debug overlay (toggle with configurable key): FPS, object count, collision boxes, velocities — no setup required.
- `ASSERT()` macro that fires in debug builds and is stripped in release.
- Built-in particle emitter **design tool** at https://killedbyapixel.github.io/LittleJS/

---

## LittleJS Advantages over Phaser 3

### Bundle size
- LittleJS minified: **~25 KB**. Phaser minified: **~1 MB** (even tree-shaken with Vite it's 600–900 KB).
- For Yandex Games where load time matters, this is a significant practical advantage.

### No scene system overhead
- Phaser's scene lifecycle (preload → create → update) adds indirection that is unnecessary for simpler games.
- LittleJS has 5 flat callbacks — easier to reason about, easier to pause/resume individual phases.
- No need to pass data through `game.registry` between scenes.

### HTML UI is simpler to wire
- In Phaser, Phaser text/buttons and DOM must be carefully separated. In LittleJS, the split is natural: LittleJS draws everything game-side, DOM handles all UI — no Phaser UI objects needed at all.
- No scene transitions needed for menus — just `setPaused(true)` and show/hide DOM screens.

### Physics simplicity
- Phaser's arcade physics works, but has quirks: body offsets, overlap vs collider, group management.
- LittleJS physics is simpler for straightforward arcade games: set properties on `EngineObject`, call `setCollision()`, done.
- If you need real physics (joints, constraints, realistic stacking), LittleJS has a Box2D plugin; Phaser has Matter.js. Both are usable.

### Particle system
- Phaser particles require a config object and a separate `ParticleEmitter` manager with manual cleanup.
- LittleJS `ParticleEmitter` is itself an `EngineObject` — it auto-destroys, can be a child of another object, and works with the same coordinate system as everything else.

### Deterministic fixed timestep
- LittleJS uses a fixed `timeDelta = 1/60` — physics is frame-rate independent and deterministic.
- Phaser uses variable delta by default; determinism requires extra work (`fixedDelta` config).

---

## LittleJS Disadvantages vs Canvas2D

### Coordinate system inversion
- LittleJS Y-axis points **upward** (mathematical convention). Canvas2D Y points downward (screen convention). When building from a Canvas2D background, translating Y coordinates is a common source of confusion.
- Tile maps defined top-to-bottom in arrays must be flipped when placed into world coordinates.

### Global mutable state
- Settings (`cameraPos`, `gravity`, `soundVolume`, etc.) are module-level globals, not per-instance. This is fine for single-game contexts but means hot module replacement (HMR) can corrupt state — a full page reload is required on save.
- Harder to unit-test in isolation compared to a pure class-based Canvas2D `Game` object.

### No multiple-canvas rendering
- LittleJS manages exactly one canvas. If you need multiple rendering contexts (e.g., minimap in a separate canvas element), you must manage the second canvas manually alongside LittleJS.

### Learning curve for world-unit coordinate system
- The world coordinate system (1 unit = `cameraScale` pixels, camera-relative positions) requires mental translation from pixel-native Canvas2D coordinates. For pure UI games (card games, match-3 boards), this adds unnecessary friction.

---

## LittleJS Disadvantages vs Phaser 3

### No Tiled editor full support
- LittleJS imports Tiled JSON but without the rich feature set of Phaser's tilemap system (object layers, custom properties, animated tiles, external tilesets, Infinite maps).
- For games with complex level design workflows in Tiled, Phaser is better.

### No built-in tween system
- Phaser has `this.tweens.add({...})` for time-based property animations. LittleJS has `Timer` and `lerp` utilities, but tweens must be written manually.
- A `tweenSystem` example plugin exists in the repo but is not part of the core.

### No Spine / skeleton animation
- For complex character animation with Spine or Dragonbones, Phaser has plugins. LittleJS has no such integration.

### No built-in UI widgets
- Phaser ships buttons, sliders, and text objects. LittleJS UI is purely DOM — fine for this project's DOM-first UI strategy, but means no in-canvas UI widgets.

### Smaller community
- Fewer StackOverflow answers, fewer extensions/plugins available. For non-standard requirements, you're writing it yourself.

### No audio sprite support
- Phaser supports audio sprites (single file, multiple cues). LittleJS `Sound` loads one file per sound object. For games with many short SFX, ZzFX eliminates this concern; for file-based audio, it means more HTTP requests.

---

## When to use which

| Scenario | Choose |
|---|---|
| Simple puzzle / card / board game (no moving objects, no physics) | **Vanilla Canvas2D** — no overhead, fastest iteration |
| Arcade platformer, shoot-em-up, runner, physics-based | **LittleJS** — physics + particles + sprites built-in |
| Complex Tiled levels, Spine animations, rich audio | **Phaser 3** — full ecosystem |
| Prototype or jam game | **LittleJS** — smallest bundle, fastest from zero to running |
| Game with heavy procedural content / no sprite assets | **LittleJS** — ZzFX + drawRect/drawCircle covers most needs |
