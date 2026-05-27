/**
 * game.js — Core game logic
 *
 * LittleJS owns the canvas and game loop.
 * This class manages game state and is called from main.js callbacks.
 *
 * World coordinates: LittleJS uses world units (1 unit = cameraScale px, default 32px).
 * Origin is top-left of the visible area; Y increases downward.
 *
 * Typical world setup:
 *   - Set cameraScale = 32  → each tile is 32×32 px on screen
 *   - Set cameraPos = vec2(levelWidth/2, levelHeight/2) to center camera
 */

import {
  EngineObject,
  ParticleEmitter,
  Sound,
  TileCollisionLayer,
  TileLayerData,
  vec2,
  rgb, hsl,
  rand, randInt, randColor,
  clamp, lerp, percent,
  drawRect, drawTile, drawText,
  mousePos, mouseIsDown, mouseWasPressed,
  keyWasPressed, keyIsDown,
  cameraPos, cameraScale,
  gravity,
  time, timeDelta,
  tile,
  PI,
  WHITE, BLACK,
} from 'littlejsengine';

// ── ZzFX sound examples — delete what you don't need ──
// Use https://killedbyapixel.github.io/ZzFX/ to design sounds
const SFX_COLLECT = new Sound([1, .1, 880, .05, .05, .1, , 2]);  // bright pop
const SFX_WRONG   = new Sound([.5, .1, 120, .05, .1, .1, , , , , , , , 5]); // low thud
const SFX_LEVELUP = new Sound([1, , 440, .05, .1, .3, , 1, , , 160, .08]);   // ascending

export class Game {
  constructor(config) {
    this.config  = config;
    this.running = false;
    this.score   = 0;
    this.level   = 1;

    // Event callbacks (set by UI)
    this._onScoreChange = null;
    this._onGameOver    = null;
    this._onLevelUp     = null;
  }

  // ── Public API (called by UI) ─────────────────────────────────

  start() {
    this.score   = 0;
    this.level   = 1;
    this.running = true;
    this._spawnLevel();
  }

  stop() {
    this.running = false;
    this._clearLevel();
  }

  onScoreChange(fn) { this._onScoreChange = fn; }
  onGameOver(fn)    { this._onGameOver = fn;    }
  onLevelUp(fn)     { this._onLevelUp = fn;     }

  // ── LittleJS callbacks (called from main.js) ─────────────────

  /** gameInit — one-time setup */
  init() {
    // Example: enable gravity for platformers
    // gravity = vec2(0, -.01);

    // Example: set world size
    // cameraScale = 32;
    // cameraPos   = vec2(16, 9);  // center of a 32×18 world
  }

  /** gameUpdate — frame logic + input */
  update() {
    if (!this.running) return;

    // TODO: input handling
    // if (keyWasPressed('Space')) { ... }
    // if (mouseWasPressed(0)) { ... }

    // TODO: update game objects, check win/lose conditions
  }

  /** gameUpdatePost — after physics, good for camera smoothing */
  updatePost() {
    if (!this.running) return;
    // Smooth camera follow example:
    // cameraPos = cameraPos.lerp(this._player?.pos ?? cameraPos, 0.1);
  }

  /** gameRender — draw before EngineObjects (backgrounds, tilemaps) */
  render() {
    // Example: solid background
    // drawRect(cameraPos, vec2(100), rgb(0.1, 0.1, 0.15));
  }

  /** gameRenderPost — draw after EngineObjects (overlays, screen-space UI) */
  renderPost() {
    // Screen-space text (position in pixels from center)
    // drawText('Score: ' + this.score, vec2(0, -300), 2, WHITE, 0.1, BLACK, 'center', 'arial', '', 0, 0);
  }

  // ── Internal helpers ──────────────────────────────────────────

  _spawnLevel() {
    // TODO: create EngineObjects, load tilemap, spawn enemies, etc.
  }

  _clearLevel() {
    // EngineObjects are auto-managed; call obj.destroy() for cleanup
    // if you keep references
  }

  _addScore(n) {
    this.score += n;
    this._onScoreChange?.(this.score);
  }

  _gameOver() {
    this.running = false;
    this._onGameOver?.(this.score);
  }

  _levelUp() {
    this.level++;
    SFX_LEVELUP.play();
    this._onLevelUp?.(this.level);
    this._spawnLevel();
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Game Objects — extend EngineObject for every game entity
// ────────────────────────────────────────────────────────────────────────────

/**
 * Example player object.
 * Delete this and create your own when building the actual game.
 */
export class Player extends EngineObject {
  /**
   * @param {import('littlejsengine').Vector2} pos  - World position
   * @param {Game} game
   */
  constructor(pos, game) {
    // EngineObject(pos, size, tileInfo, angle, color)
    super(pos, vec2(1), tile(0, 16), 0, WHITE);

    this.game = game;

    // Physics
    this.setCollision(true, true, true);  // collideSolids, isSolid, collideTiles
    this.gravityScale = 1;
    this.friction     = 0.8;
    this.damping      = 0.8;
  }

  update() {
    super.update();  // always call super — handles physics, collisions, children

    // Horizontal movement
    const moveX = (keyIsDown('ArrowRight') || keyIsDown('KeyD') ? 1 : 0)
                - (keyIsDown('ArrowLeft')  || keyIsDown('KeyA') ? 1 : 0);
    this.velocity.x = moveX * 0.2;

    // Jump
    if ((keyWasPressed('ArrowUp') || keyWasPressed('Space') || keyWasPressed('KeyW'))
        && this.groundObject) {
      this.velocity.y = 0.35;
    }

    // Mirror sprite based on direction
    if (moveX !== 0) this.mirror = moveX < 0;
  }

  collideWithObject(o) {
    // Return false to pass through, true to collide
    return true;
  }
}
