# LittleJS — Engine Guide for RTDxE Games

LittleJS is a lightweight, fast WebGL2/Canvas2D hybrid engine designed for HTML5 games.  
Use the `_templates/littlejs/` template for any new game that is more complex than a pure DOM puzzle.  
Use Phaser 3 only when you need a physics engine beyond arcade physics (Box2D, Matter.js) or complex Tiled-heavy level editors.

---

## Architecture

```
index.html          ← shell + DOM UI (#ui, z-index:10)
src/
  main.js           ← bootstrap + engineInit() + 5 lifecycle callbacks
  game.js           ← Game class (state, logic, EngineObjects)
  ui.js             ← UI class (DOM screens, HUD, bridge wiring)
public/
  tiles.png         ← sprite sheet(s) loaded by engineInit
i18n/
  en.json / ru.json
config.json
vite.config.js
package.json
```

### How the rendering pipeline works

```
engineInit(gameInit, gameUpdate, gameUpdatePost, gameRender, gameRenderPost, assets)
         │
         ├─ loads assets from imageSources[]
         ├─ calls gameInit() once
         └─ starts the loop at 60 fps:
              gameUpdate()       → input polling, game logic
              (physics solver)   → moves EngineObjects, resolves collisions
              gameUpdatePost()   → camera, UI logic
              gameRender()       → draw backgrounds / tilemaps (before objects)
              (object rendering) → auto-renders all live EngineObjects
              gameRenderPost()   → HUD overlays, screen-space text (after objects)
```

### Canvas ownership

LittleJS **creates its own `<canvas>`** and appends it to `<body>`.  
DOM UI (`#ui`) sits above it via `position: fixed; z-index: 10`.  
Never create a `<canvas>` in `index.html` yourself — LittleJS won't use it.

---

## Quick-start

```bash
cp -r _templates/littlejs my-game-name
cd my-game-name
npm install
npm run dev        # http://localhost:5175
```

---

## engineInit

```js
engineInit(
  gameInit,         // () → void  — one-time setup
  gameUpdate,       // () → void  — game logic, input
  gameUpdatePost,   // () → void  — post-physics: camera, UI
  gameRender,       // () → void  — draw before objects (bg, tilemaps)
  gameRenderPost,   // () → void  — draw after objects (HUD, overlays)
  ['tiles.png'],    // string[]   — image URLs pre-loaded before gameInit
);
```

Assets in `public/` are loaded by URL relative to the page (e.g. `'tiles.png'`).  
In Vite builds, files in `public/` are copied as-is to `dist/` — use `public/` for sprites.

---

## Global Time & State

| Variable       | Type    | Description                               |
|----------------|---------|-------------------------------------------|
| `frame`        | number  | Current frame number since engine start   |
| `time`         | number  | Engine seconds since start (affected by timeScale) |
| `timeReal`     | number  | Wall-clock seconds, unaffected by pause   |
| `timeDelta`    | number  | Fixed frame delta = 1/60                  |
| `frameRate`    | number  | Target FPS = 60                           |
| `paused`       | boolean | Whether simulation is paused              |

```js
import { time, timeDelta, frame, setPaused, getPaused } from 'littlejsengine';

setPaused(true);   // freeze simulation (gameUpdate still called for UI)
setPaused(false);  // resume
```

> **Pause behaviour:** when paused, `gameUpdate` is NOT called, but `gameUpdatePost` and both render callbacks still are. Use `gameUpdatePost` for pause-screen UI logic.

---

## Camera

```js
import { cameraPos, cameraScale, vec2 } from 'littlejsengine';

// World units: 1 unit = cameraScale pixels on screen (default 32px)
cameraPos   = vec2(16, 9);   // center on a 32×18 world
cameraScale = 32;            // zoom level
```

Smooth camera follow in `gameUpdatePost`:
```js
function gameUpdatePost() {
  if (player) cameraPos = cameraPos.lerp(player.pos, 0.1);
}
```

---

## EngineObject

The base class for all game entities. Automatically managed by the engine — no need to maintain your own list.

```js
import { EngineObject, vec2, tile, WHITE } from 'littlejsengine';

class Enemy extends EngineObject {
  constructor(pos) {
    // EngineObject(pos, size, tileInfo, angle, color)
    super(pos, vec2(1), tile(3, 16), 0, WHITE);

    this.setCollision(true, true, true); // collideSolids, isSolid, collideTiles
    this.gravityScale = 1;
    this.mass         = 1;
    this.damping      = 0.9;
  }

  update() {
    super.update();       // MUST call — runs physics, children
    // custom logic here
  }

  collideWithObject(other) {
    // Return true to collide, false to pass through
    return !(other instanceof Bullet);
  }
}
```

### Key EngineObject properties

| Property        | Default | Description                              |
|-----------------|---------|------------------------------------------|
| `pos`           | vec2    | World-space position                     |
| `size`          | vec2    | World-space size (used for AABB)         |
| `velocity`      | vec2    | Current velocity                         |
| `angle`         | 0       | Rotation in radians                      |
| `mirror`        | false   | Flip sprite horizontally                 |
| `gravityScale`  | 1       | Multiply engine gravity                  |
| `mass`          | 1       | 0 = static (immovable)                   |
| `damping`       | 1       | Velocity multiplier per frame (0–1)      |
| `friction`      | 0.8     | Ground friction                          |
| `restitution`   | 0       | Bounciness (0–1)                         |
| `renderOrder`   | 0       | Lower = drawn first (behind others)      |
| `groundObject`  | null    | The object/tile below (for jump checks)  |
| `destroyed`     | false   | True after destroy() is called           |

### Collision setup

```js
obj.setCollision(
  collideSolidObjects,  // this object pushes/is pushed by other solids
  isSolid,              // this object acts as a solid for others
  collideTiles,         // this object collides with tile layers
  collideRaycast        // this object blocks raycasts
);
```

### Destroy

```js
obj.destroy();            // removes from engine next frame, destroys children
obj.destroy(true);        // immediate removal
```

### Parent/child hierarchy

```js
parent.addChild(child, localPos, localAngle);
parent.removeChild(child);
// child.localPos / child.localAngle are relative to parent
```

---

## Sprite Sheets & Tiles

LittleJS uses a single tile sheet (or multiple textures loaded via `engineInit` `imageSources`).

```js
import { tile, tileDefaultSize } from 'littlejsengine';

// tile(index, size, textureIndex, padding, bleed)
// index: position in grid (left-to-right, top-to-bottom, 0-based)
// size:  tile size in pixels (defaults to tileDefaultSize = vec2(16))
const playerTile  = tile(0, 16);     // first tile, 16px
const enemyTile   = tile(5, vec2(32, 32));  // 6th tile, 32×32
const bigTile     = tile(vec2(2,1), 16);    // 2D grid index
```

**Sprite sheet layout:** tiles are arranged left-to-right, top-to-bottom, each `tileSize` pixels wide/tall.

**Settings for pixel art:**
```js
import { tilesPixelated } from 'littlejsengine';
tilesPixelated = true;   // nearest-neighbor, no anti-aliasing
```

**Multiple textures:**
```js
engineInit(..., ['tiles.png', 'bg.png', 'ui.png']);
// Texture index 0 = tiles.png, 1 = bg.png, 2 = ui.png
tile(0, 16, 1)   // tile from bg.png
```

---

## Drawing

All draw functions use **world-space coordinates** by default.  
Pass `screenSpace: true` to draw relative to the canvas in pixels.

```js
import {
  drawRect, drawCircle, drawLine, drawTile, drawText,
  drawTextScreen,
  vec2, rgb, hsl,
} from 'littlejsengine';

// Rectangle
drawRect(vec2(0, 0), vec2(2, 1), rgb(1, 0, 0));

// Circle
drawCircle(pos, 0.5, hsl(0.6, 1, 0.5));

// Line
drawLine(vec2(-5, 0), vec2(5, 0), 0.1, rgb(1, 1, 0));

// Tile/sprite (bypasses object system)
drawTile(pos, vec2(1), tile(0, 16));

// Text in world space
drawText('Hello', vec2(0, 2), 0.8, rgb(1,1,1));

// Text in screen pixels (for HUD)
drawTextScreen('Score: 42', vec2(0, -280), 24, rgb(1,1,1), 2, rgb(0,0,0));
// pos is pixels from center of canvas; positive Y = up

// Gradient rectangle
drawRectGradient(pos, size, colorTop, colorBottom);

// Regular polygon
drawRegularPoly(pos, 0.8, 6, hsl(0.3, 1, 0.5)); // hexagon
```

### Coordinate system

- **World space:** origin at `(0,0)`, Y increases **upward**, 1 unit = `cameraScale` pixels
- **Screen space:** origin at **center** of canvas, Y increases **upward**, pixels

### Additive blending (glow effects)

```js
import { setBlendMode } from 'littlejsengine';
setBlendMode(true);   // additive — for particles, glows
// ... draw calls ...
setBlendMode(false);  // back to normal
```

---

## Input

```js
import {
  keyIsDown, keyWasPressed, keyWasReleased,
  mousePos, mouseIsDown, mouseWasPressed, mouseWasReleased,
  mouseWheel,
  gamepadIsDown, gamepadWasPressed, gamepadStick,
} from 'littlejsengine';

// Keyboard — key string is the KeyboardEvent.code value
if (keyIsDown('ArrowLeft'))       { /* held */ }
if (keyWasPressed('Space'))       { /* just pressed this frame */ }
if (keyWasReleased('KeyA'))       { /* just released */ }

// Direction vector from WASD / arrow keys
const dir = keyDirection('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');

// Mouse — mousePos is in world space
if (mouseWasPressed(0))           { /* left click */ }
if (mouseIsDown(2))               { /* right held */ }
const worldPos = mousePos;        // Vector2

// Gamepad (button indices follow standard gamepad layout)
if (gamepadWasPressed(0))         { /* A button */ }
const stick = gamepadStick(0);    // left stick as Vector2
```

> **WASD auto-maps to arrows:** by default `inputWASDEmulateDirection = true` — WASD fires arrow key events.

---

## Sound — ZzFX & Files

### ZzFX (no file required)

Design sounds at **https://killedbyapixel.github.io/ZzFX/** — it outputs a parameter array.

```js
import { Sound } from 'littlejsengine';

// Parameters from ZzFX designer:
const sndJump    = new Sound([1, .1, 440, .05, .1, .2, , 1]);
const sndCollect = new Sound([1, .1, 880, .05, .05, .1, , 2]);
const sndHit     = new Sound([.5, .1, 120, .05, .1, .1, , , , , , , , 5]);

// Play
sndJump.play();

// Spatial audio (fades by distance from camera)
sndCollect.play(enemy.pos);

// With pitch/volume
sndHit.play(pos, 0.8, 0.9);  // volume=0.8, pitch=0.9
```

### Audio files (mp3/ogg/wav)

```js
const music = new Sound('assets/bgm.mp3');
music.playMusic(0.4, true);   // volume=0.4, loop=true

// Control the instance
const inst = music.playMusic(0.4, true);
inst.setVolume(0.2);
inst.stop(1.0);  // fade out over 1 second
inst.pause();
inst.resume();
```

### ZzFXM music (procedural, no files)

```js
import { Music } from 'littlejsengine';
// ZzFXM data from https://keithclark.github.io/ZzFXM/
const bgm = new Music(zzfxmData);
bgm.playMusic(0.5, true);
```

### Global toggle (from UI)

```js
import { setSoundEnable } from 'littlejsengine';
setSoundEnable(false);   // mute everything
setSoundEnable(true);    // unmute
```

---

## Particle Effects

```js
import { ParticleEmitter, vec2, hsl, WHITE, CLEAR_WHITE, PI } from 'littlejsengine';

// One-shot burst (emitTime > 0 → auto-destroys after N seconds)
const emitter = new ParticleEmitter(
  pos,               // vec2 — emit position
  0,                 // angle — direction (0 = up)
  0.5,               // emitSize — spawn radius
  0.2,               // emitTime — 0 = forever, >0 = burst duration
  50,                // emitRate — particles/sec
  PI,                // emitConeAngle — spread cone half-angle
  tile(8, 16),       // tileInfo — particle sprite (undefined = solid square)
  hsl(0.1, 1, 0.5),  // colorStartA
  hsl(0.15, 1, 0.7), // colorStartB (random between A and B)
  hsl(0.1, 1, 0.5, 0),   // colorEndA (alpha fades to 0)
  hsl(0.15, 1, 0.7, 0),  // colorEndB
  0.5,               // particleTime — particle lifetime seconds
  0.2,               // sizeStart
  0.5,               // sizeEnd
  0.2,               // speed
  0.1,               // angleSpeed
  0.95,              // damping
  0.95,              // angleDamping
  0,                 // gravityScale
  PI,                // particleConeAngle
  0.1,               // fadeRate
  0.3,               // randomness
  false,             // collideTiles
  true,              // additive (glow effect)
);

// Continuous emitter attached to an object
const trail = new ParticleEmitter(vec2(), 0, 0, 0, 20, PI/4);
player.addChild(trail, vec2(0, -0.5));  // attached below player

// Stop emitting (lets existing particles die naturally)
emitter.emitRate = 0;

// Stop + kill immediately
emitter.destroy(true);
```

---

## Tilemaps

```js
import {
  TileLayer, TileLayerData, TileCollisionLayer,
  tile, vec2, rgb,
} from 'littlejsengine';

// Create a 32×18 tile layer
const layer = new TileLayer(vec2(0), vec2(32, 18), tile(0, 16));

// Set individual tiles
// TileLayerData(tileIndex, direction=0, mirror=false, color=WHITE)
layer.setData(vec2(5, 3), new TileLayerData(1));
layer.setData(vec2(6, 3), new TileLayerData(2, 0, true));  // mirrored

// Redraw the cached canvas
layer.redraw();

// Collision layer — same API + collision methods
const collision = new TileCollisionLayer(vec2(0), vec2(32, 18), tile(0, 16));
collision.setCollisionData(vec2(5, 3), 1);   // 1 = solid
collision.getCollisionData(vec2(5, 3));       // returns 1

// Raycast
const hit = collision.collisionRaycast(startPos, endPos);
// Returns: null (no hit) or Vector2 (hit position)

// Load from Tiled JSON export
import { tileLayersLoad } from 'littlejsengine';
const layers = tileLayersLoad(tiledJsonData, tile(0, 16));
```

---

## Pathfinding (A\* plugin)

LittleJS ships an optional A* plugin in `plugins/`.

```js
import { pathfindingInit, aStar } from './plugins/pathfinding.js';

// Init with map size
pathfindingInit(vec2(mapW, mapH));

// Find path (returns array of Vector2 waypoints, or [])
const path = aStar(startPos, goalPos, (pos) => {
  return collision.getCollisionData(pos) === 0; // passable?
});
```

---

## Settings Reference

Set these **before** `engineInit()`:

```js
import {
  canvasMaxSize, canvasFixedSize, canvasPixelated, tilesPixelated,
  tileDefaultSize,
  glEnable,
  objectDefaultDamping, objectDefaultFriction, objectDefaultRestitution,
  objectMaxSpeed,
  gravity,
  soundVolume, soundDefaultRange,
  touchGamepadEnable, touchGamepadButtonCount,
  inputWASDEmulateDirection,
  showSplashScreen,
  headlessMode,
} from 'littlejsengine';

canvasMaxSize           = vec2(1920, 1080);  // cap canvas size
canvasFixedSize         = vec2(800, 600);    // lock to exact size
canvasPixelated         = true;              // CSS image-rendering: pixelated
tilesPixelated          = true;              // nearest-neighbor textures (pixel art)
tileDefaultSize         = vec2(16);          // default tile size in px

glEnable                = true;              // WebGL2 (false = Canvas2D only)

gravity                 = vec2(0, -0.01);    // world gravity vector
objectDefaultDamping    = 0.99;
objectDefaultFriction   = 0.8;
objectDefaultRestitution = 0;
objectMaxSpeed          = 1;                 // max velocity per frame

soundVolume             = 0.3;              // master volume
soundDefaultRange       = 40;               // world-units max range

touchGamepadEnable      = true;              // show on-screen controls
touchGamepadButtonCount = 2;                 // 0–4 face buttons

showSplashScreen        = false;             // LittleJS branding screen
headlessMode            = false;             // server-side / testing, no canvas
```

---

## RTDxE Bootstrap Integration

The template uses `_shared/bootstrap.js` the same way as other templates:

```js
import { bootstrap, bridge, i18n } from '../../_shared/bootstrap.js';

await bootstrap('My Game', import.meta.url, { ads: { ... } }, async ({ cfg }) => {
  // 1. Apply sound from config
  setSoundEnable(cfg.audio?.enabledByDefault ?? true);

  // 2. Wire bridge pause/resume → LittleJS pause
  bridge.on('pause',  () => setPaused(true));
  bridge.on('resume', () => setPaused(false));

  // 3. Tab hide → pause
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPaused(true);
  });

  // 4. Start LittleJS
  engineInit(gameInit, gameUpdate, gameUpdatePost, gameRender, gameRenderPost, ['tiles.png']);
  ui.showMenu();
});
```

### Save/Load

```js
// Save
bridge.saveProgress({ score: 42, level: 3, unlocks: ['item_a'] });

// Load
const data = await bridge.loadProgress();
if (data?.score) restoreFrom(data);
```

### Ads

```js
// Interstitial on session end (game over)
bridge.onSessionEnd();

// Rewarded ad (button click)
bridge.showRewardedAd(() => {
  grantExtraLife();
});
```

---

## Pause / Resume Pattern

```js
// From bridge (Yandex Games ad events):
bridge.on('pause',  () => setPaused(true));
bridge.on('resume', () => setPaused(false));

// Manual pause button:
document.getElementById('hud-pause').onclick = () => {
  setPaused(true);
  ui.showPause();
};
document.getElementById('btn-resume').onclick = () => {
  setPaused(false);
  ui.hidePause();
};

// Tab hide:
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPaused(true);
  // Don't auto-resume — let the player decide
});
```

> `setPaused(true)` freezes `gameUpdate` and physics but keeps `gameUpdatePost` and rendering running, so menus stay responsive.

---

## Post-processing Shaders (WebGL)

LittleJS supports Shadertoy-style fragment shaders for post-processing effects.

```js
import { glInitPostProcess } from 'littlejsengine';

// Run after engineInit()
glInitPostProcess(`
  precision mediump float;
  uniform sampler2D iChannel0;
  uniform vec2 iResolution;
  void main() {
    vec2 uv = gl_FragCoord.xy / iResolution.xy;
    // Scanlines effect
    float scan = sin(uv.y * iResolution.y * 3.14159) * 0.04;
    gl_FragColor = texture2D(iChannel0, uv) - vec4(scan);
  }
`);
```

---

## Timer

```js
import { Timer } from 'littlejsengine';

const reloadTimer = new Timer(1.5);   // starts countdown for 1.5 seconds

// In update():
if (reloadTimer.elapsed()) {
  reload();
  reloadTimer.set(1.5);   // restart
}

if (reloadTimer.active()) {
  const progress = reloadTimer.getPercent(); // 0→1 as time passes
}
```

---

## Math & Utilities

```js
import {
  vec2, rgb, hsl,
  clamp, lerp, percent, smoothStep,
  rand, randInt, randBool, randSign, randVec2, randInCircle, randColor,
  mod, abs, floor, ceil, round, min, max, sign,
  PI, sin, cos, atan2,
  lerpAngle, distanceAngle,
  oscillate,
  isOverlapping,
} from 'littlejsengine';

// Vector2 creation
const a = vec2(3, 4);         // explicit x,y
const b = vec2(5);            // x=y=5
const c = vec2();             // x=y=0

// Vector2 operations (all immutable — return new Vector2)
a.add(b)                      // addition
a.subtract(b)                 // subtraction
a.scale(2)                    // scalar multiply
a.normalize()                 // unit vector
a.length()                    // magnitude
a.distance(b)                 // distance to b
a.dot(b)                      // dot product
a.lerp(b, 0.5)                // midpoint
a.rotate(PI/2)                // rotate 90° CCW
a.angle()                     // angle in radians

// Color (channels 0–1)
rgb(1, 0, 0)                  // red
hsl(0.6, 1, 0.5)              // blue via HSL
hsl(0.3, 1, 0.5, 0.8)         // green, 80% opacity
new Color(1,1,1).lerp(new Color(0,0,0), 0.5)  // grey
rgb(1,0,0).mutate(0.1)        // slightly randomized

// Math
clamp(x, 0, 1)                // clamp to range
lerp(a, b, t)                 // linear interpolation
percent(x, min, max)          // inverse lerp → 0..1
smoothStep(t)                 // smooth 0→1 with ease in/out
oscillate(freq, amplitude)    // smooth oscillation using current time

// Random
rand(1, 0)                    // float in [0, 1)
rand(5, 2)                    // float in [2, 5)
randInt(10)                   // integer in [0, 9]
randInt(5, 2)                 // integer in [2, 4]
randBool(0.3)                 // true 30% of the time
randSign()                    // -1 or 1
randVec2(1)                   // unit vector with random angle
randInCircle(5, 1)            // random point in ring radius 1–5
randColor(colorA, colorB)     // random color between A and B
```

---

## Common Patterns

### Spawning objects at game start

```js
// In gameInit():
function gameInit() {
  cameraPos   = vec2(WORLD_W / 2, WORLD_H / 2);
  cameraScale = 32;
  gravity     = vec2(0, -0.01);

  buildLevel();
  game.init();
}
```

### Object pool replacement

LittleJS auto-pools destroyed objects. Just `destroy()` and `new` as needed.  
For bullets/projectiles that fire often, keep a reference and `destroy()` on impact:

```js
class Bullet extends EngineObject {
  update() {
    super.update();
    if (this.pos.y < -5) this.destroy();  // fell off screen
  }
  collideWithObject(o) {
    if (o instanceof Enemy) {
      o.takeDamage(1);
      this.destroy();
      return false;
    }
    return true;
  }
}
```

### Detecting ground contact

```js
update() {
  super.update();
  const onGround = !!this.groundObject;
  if (onGround && keyWasPressed('Space')) {
    this.velocity.y = 0.4;  // jump
  }
}
```

### Juicy hit feedback

```js
// Screen shake via cameraPos offset
let shakeTimer = new Timer();
function screenShake(amount = 0.3, duration = 0.2) {
  shakeTimer.set(duration);
  _shakeAmount = amount;
}
// In gameUpdatePost():
if (shakeTimer.active()) {
  const t = shakeTimer.getPercent();
  cameraPos = cameraPos.add(randVec2(_shakeAmount * (1 - t)));
}

// Object scale bounce
this.drawSize = vec2(1.4);  // set in update on hit
// lerp back to normal each frame:
this.drawSize = this.drawSize.lerp(this.size, 0.2);
```

### Tilemap from array

```js
const MAP = [
  '################',
  '#.......P......#',
  '#..EEEE.......##',
  '################',
];
function buildLevel() {
  const W = MAP[0].length, H = MAP.length;
  const col = new TileCollisionLayer(vec2(0), vec2(W, H));
  const vis = new TileLayer(vec2(0), vec2(W, H));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ch = MAP[H - 1 - y][x];  // flip Y (LittleJS Y-up)
      if (ch === '#') {
        col.setCollisionData(vec2(x, y), 1);
        vis.setData(vec2(x, y), new TileLayerData(0));  // wall tile
      }
      if (ch === 'P') new Player(vec2(x, y));
      if (ch === 'E') new Enemy(vec2(x, y));
    }
  }
  vis.redraw();
}
```

---

## Debug Mode

```js
import { debugMode, setDebugKey } from 'littlejsengine';

// Press backtick (`) to toggle debug overlay
setDebugKey('Backquote');
// Shows: FPS, object count, collision boxes, velocities
```

When `engineInit` loads `littlejs.js` (debug build), asserts are active:
```js
ASSERT(condition, message);  // throws in debug, no-op in release
```

---

## Build & Deploy

```bash
# Development
npm run dev     # Vite dev server on :5175, HMR

# Production
npm run build   # outputs to dist/
# dist/ is deployable as-is to nginx at /yg/{game-name}/

# Preview build
npm run preview
```

> **Vite HMR with LittleJS:** LittleJS stores engine state in globals. HMR partial updates corrupt state.  
> The vite-starter pattern forces full reload on every save — add this to `main.js`:
> ```js
> if (import.meta.hot) import.meta.hot.accept(() => location.reload());
> ```

### Build output < 100 MB

LittleJS minified is ~25 KB. The entire game bundle (JS + sprites) should be well under 1 MB.  
ZzFX sounds add 0 bytes to bundle size. Sprite sheets are the main size driver.

---

## Responsive & Mobile

LittleJS handles canvas resizing automatically — it respects `canvasMaxSize` and fills the viewport.

```js
// Portrait mobile — square world fits both orientations
canvasMaxSize = vec2(1080, 1920);  // allow portrait

// Fixed aspect ratio (letterbox)
canvasMinAspect = 16/9;
canvasMaxAspect = 16/9;
```

**Touch controls:** LittleJS has a built-in touch gamepad:
```js
touchGamepadEnable      = true;
touchGamepadButtonCount = 2;   // face buttons
touchGamepadAnalog      = true;
```
Or handle raw touch via mouse events — `mousePos` and `mouseWasPressed(0)` work on touch too.

---

## TV Support

```js
// Arrow keys mapped to d-pad automatically (gamepadDirectionEmulateStick = true)
// OK button = Enter (gamepad button 0)
// Back = Escape/Backspace (gamepad button 1)

// Keyboard navigation on all buttons
touchGamepadEnable = false;   // disable on TV
gamepadsEnable     = true;
```

---

## Yandex Games Compliance with LittleJS

| Requirement | Implementation |
|---|---|
| `bridge.gameReady()` | Called via `loader.complete()` inside bootstrap |
| Save progress | `bridge.saveProgress(data)` in `ui.js` on score change |
| Tab hide pause | `visibilitychange` → `setPaused(true)` in `main.js` |
| Ad pause | `bridge.on('pause/resume')` → `setPaused()` |
| Sound toggle | `setSoundEnable(bool)` from `ui.js` |
| Touch controls | `touchGamepadEnable = true` or mouse events |
| No scrollbars | LittleJS sets `body { overflow: hidden }` automatically |

---

## ZzFX Sound Design Reference

Quick parameter map for the 21-parameter ZzFX array:

```
[volume, randomness, frequency, attack, sustain, release,
 shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime,
 repeatTime, noise, modulation, bitCrush, delay,
 sustainVolume, decay, tremolo, filter]
```

| Shape | Value | Sound type |
|-------|-------|------------|
| Sine | 0 | Smooth tones |
| Triangle | 1 | Mellow buzzy |
| Sawtooth | 2 | Harsh synth |
| Tan | 3 | Distorted |
| Noise | 4 | Explosions, impacts |
| Square duty | 5 | Retro chip sounds |

**Common presets:**
```js
// Coin collect — bright pop
new Sound([1, .1, 880, .05, .05, .1, , 2])

// Jump — short whoosh
new Sound([.5, , 440, , .05, .1, , 1, .1])

// Explosion — rumble
new Sound([1, .3, 100, , .2, .3, 4, , , , , , , 5])

// Hit — thud
new Sound([.8, .2, 150, .05, .1, .15, 4, , , , , , , 8])

// Level complete — ascending chime
new Sound([1, , 440, .05, .1, .3, , 1, , , 160, .08])

// Error/wrong — descending buzz
new Sound([.6, .1, 200, .05, .1, .2, 3, , -.1])
```

---

## Differences from Canvas2D / Phaser Templates

See `_docs/engine-comparison.md` for full technical analysis.

**Key differences for day-to-day development:**

| Topic | Canvas2D template | LittleJS template |
|---|---|---|
| Game loop | Manual rAF in `game.js` | Owned by `engineInit` |
| Canvas | `<canvas id="game-canvas">` in HTML | Auto-created by LittleJS |
| Physics | None — manual | Built-in AABB arcade |
| Sprites | Manual `ctx.drawImage` | `EngineObject` with `tileInfo` |
| Particles | None — manual | `ParticleEmitter` class |
| Sound | External files via `<audio>` | ZzFX (no files) or file `Sound` class |
| Input | Manual `addEventListener` | `keyIsDown`, `mouseWasPressed` etc |
| Camera | Manual offset math | `cameraPos`, `cameraScale` globals |
