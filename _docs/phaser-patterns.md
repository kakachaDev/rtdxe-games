# Phaser 3 — Patterns for This Project

Reference for patterns we use across all Phaser-based games. Update this when a new pattern is established.

---

## Scene Architecture

We use 3 mandatory scenes per game:

| Scene | Key | Purpose |
|---|---|---|
| BootScene | `'Boot'` | Preload assets, drive loader progress, call `loader.complete()` |
| TutorialScene | `'Tutorial'` | Wire HTML tutorial UI, navigate to Game on done |
| GameScene | `'Game'` | Main gameplay, HUD wiring, pause/resume |

**Rule:** HTML UI (menus, HUD) is always DOM. Never use Phaser text/buttons for UI. Phaser renders only game objects.

Scene transition: `this.scene.start('NextScene')` — always by key, never by class reference.

Pass shared state via `game.registry`:
```js
// In main.js preBoot callback:
game.registry.set('config', cfg);
game.registry.set('bridge', bridge);
game.registry.set('i18n', i18n);

// In any scene:
const cfg = this.registry.get('config');
```

---

## Asset Loading (BootScene)

```js
preload() {
  const loader = this.registry.get('loader');

  this.load.on('progress', v => loader.setProgress(0.7 + v * 0.3));

  // Images
  this.load.image('key', 'assets/image.png');
  // Spritesheets
  this.load.spritesheet('player', 'assets/player.png', { frameWidth: 32, frameHeight: 32 });
  // Audio
  this.load.audio('bgm', ['assets/bgm.ogg', 'assets/bgm.mp3']);
  // JSON data
  this.load.json('levels', 'assets/levels.json');
}
```

Asset path is relative to `index.html`. In Vite builds, put assets in `public/assets/` — they copy to `dist/assets/` as-is.

---

## Scale / Responsive

In `main.js` Phaser config:
```js
scale: {
  mode: Phaser.Scale.FIT,       // Scales to fit container while preserving aspect ratio
  autoCenter: Phaser.Scale.CENTER_BOTH,
  width: cfg.width,              // From config.json — logical resolution
  height: cfg.height,
}
```

For **square games (1:1):** set `width === height` (e.g. 600×600).  
For **landscape-only:** use 800×480 or similar.  
For **adaptive (both orientations):** use `Phaser.Scale.RESIZE` mode and recalculate positions in a `resize` handler:
```js
// In create():
this.scale.on('resize', this.handleResize, this);

handleResize(gameSize) {
  const { width, height } = gameSize;
  // reposition/rescale objects
}
```

---

## Physics

```js
// Arcade physics (default for most games):
physics: { default: 'arcade', arcade: { gravity: { y: 300 }, debug: cfg.debug } }

// Body setup:
this.physics.add.sprite(x, y, 'key');
sprite.setCollideWorldBounds(true);

// Colliders:
this.physics.add.collider(player, platforms);
this.physics.add.overlap(player, coins, collectCoin, null, this);
```

For tile-based games consider `Phaser.Tilemaps` — see Phaser docs.

---

## Animations

```js
// Define once in BootScene or GameScene.create():
this.anims.create({
  key: 'walk',
  frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
  frameRate: 10,
  repeat: -1,
});

// Play:
sprite.anims.play('walk', true); // true = ignore if already playing
sprite.anims.stop();
```

---

## Audio

```js
// In GameScene.create():
this._bgm = this.sound.add('bgm', { loop: true, volume: 0.4 });
this._sfxJump = this.sound.add('jump');

// Start BGM:
if (cfg.audio.enabledByDefault) this._bgm.play();

// Bridge pause hook (Yandex Games requirement):
bridge.on('pause', () => this.sound.pauseAll());
bridge.on('resume', () => this.sound.resumeAll());

// Sound toggle:
toggleSound() {
  this._soundOn = !this._soundOn;
  this.sound.mute = !this._soundOn;
}
```

---

## Game Objects — Object Pool

For games with many repeated objects (bullets, particles, enemies):
```js
// Create pool in create():
this._bullets = this.physics.add.group({
  classType: Phaser.Physics.Arcade.Image,
  maxSize: 20,
  runChildUpdate: true,
});

// Get from pool (returns null if maxSize reached):
const bullet = this._bullets.get(x, y, 'bullet');
if (bullet) {
  bullet.setActive(true).setVisible(true);
  bullet.setVelocityY(-400);
}

// Return to pool:
bullet.setActive(false).setVisible(false);
bullet.body.reset(0, 0);
```

---

## Input

```js
// Keyboard:
this._cursors = this.input.keyboard.createCursorKeys();
this._wasd = this.input.keyboard.addKeys({ up: 'W', left: 'A', down: 'S', right: 'D' });
// In update(): if (this._cursors.left.isDown) { ... }

// Pointer (mouse + touch):
this.input.on('pointerdown', (ptr) => { /* ptr.x, ptr.y */ });
this.input.on('pointerup', (ptr) => { ... });

// Swipe detection (manual):
let startX, startY;
this.input.on('pointerdown', p => { startX = p.x; startY = p.y; });
this.input.on('pointerup', p => {
  const dx = p.x - startX, dy = p.y - startY;
  if (Math.abs(dx) > 40) { /* horizontal swipe */ }
  if (Math.abs(dy) > 40) { /* vertical swipe */ }
});
```

---

## Pause / Resume from External Events

```js
// GameScene.create():
bridge.on('pause', () => {
  this.scene.pause();
  // show pause overlay if needed
});
bridge.on('resume', () => {
  this.scene.resume();
});

// Manual pause button (HUD):
document.getElementById('hud-pause').onclick = () => {
  this.scene.pause();
  document.getElementById('screen-pause').classList.remove('hidden');
};
```

---

## Vite + Phaser — Things to Know

- `base: './'` in `vite.config.js` — required for nginx alias compatibility
- Put static assets in `public/` (copied as-is), not in `src/` (Vite processes those)
- Phaser imports: `import Phaser from 'phaser'` — Vite tree-shakes unused modules
- `npm run dev` runs on port 5174 (not 5173 — that's already taken by another project)
- After `npm run build`, serve `dist/` via nginx — the `index.html` uses relative paths

---

## Common Mistakes

| Mistake | Fix |
|---|---|
| `this.add.text()` for UI | Use DOM HTML instead |
| `this.scene.start()` losing registry data | Registry is global to the game instance — data persists |
| Phaser WebGL warnings on launch | Set `backgroundColor` in config, or use `type: Phaser.CANVAS` for simple games |
| Audio not playing on mobile | Phaser requires user interaction first — play audio in a pointer/click handler |
| `loader.complete()` called before assets loaded | Always call it in `BootScene.create()`, after `preload()` finishes |
