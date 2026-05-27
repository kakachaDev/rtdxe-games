/**
 * main.js — LittleJS entry point + RTDxE bootstrap integration
 *
 * Architecture:
 *   - LittleJS drives the game loop (engineInit → 5 callbacks)
 *   - RTDxE bootstrap handles bridge/i18n/ads/saves
 *   - Game class holds all game-specific logic
 *   - UI class controls the HTML overlay (menus, HUD, etc.)
 *
 * LittleJS creates and manages its own <canvas> inside <body>.
 * The #ui div sits above it via z-index: 10.
 */

import {
  engineInit,
  setPaused, getPaused,
  soundEnable, setSoundEnable,
  cameraPos, cameraScale,
  vec2,
} from 'littlejsengine';

import { bootstrap, bridge, i18n } from '../../_shared/bootstrap.js';
import { Game } from './game.js';
import { UI } from './ui.js';

// ── Module-level references shared between LittleJS callbacks and bootstrap ──
let game = null;
let ui   = null;

// ── Bootstrap: load config, init bridge/i18n, then start LittleJS ──
await bootstrap('Game Title', import.meta.url, {
  ads: {
    interstitialEveryNMinutes: 5,
    interstitialEveryNLevels: 3,
    stickyBannerEnabled: false,
    rewardedMotivation: { enabled: true, reward: 'extra-life' },
  },
  audio: { enabledByDefault: true },
  analytics: { ymCounterId: 0 },
}, async ({ cfg }) => {

  // ── Apply initial sound state from config ──
  setSoundEnable(cfg.audio?.enabledByDefault ?? true);

  // ── Bridge hooks — pause/resume LittleJS simulation ──
  bridge.on('pause',  () => setPaused(true));
  bridge.on('resume', () => setPaused(false));

  // ── Tab visibility — pause when hidden ──
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPaused(true);
    // Resume is handled by bridge or the user pressing Resume
  });

  // ── Create game + UI instances ──
  game = new Game(cfg);
  ui   = new UI(game, bridge, i18n, cfg);

  // ── Start LittleJS ──
  // imageSources: list of tile sheet URLs loaded before gameInit fires.
  // Use 'tiles.png' if you have a sprite sheet, or leave [] for procedural/ZzFX only.
  engineInit(
    gameInit,
    gameUpdate,
    gameUpdatePost,
    gameRender,
    gameRenderPost,
    ['tiles.png'],   // ← remove if not using sprite sheets
  );

  // Show the initial menu after LittleJS canvas is ready
  // (engineInit is sync — canvas exists immediately after call)
  ui.showMenu();
});

// ────────────────────────────────────────────────────────────────────────────
// LittleJS lifecycle callbacks
// ────────────────────────────────────────────────────────────────────────────

/** Called once on startup — create game objects, load level data */
function gameInit() {
  // Configure camera
  // cameraPos = vec2(0, 0);   // world-space center
  // cameraScale = 32;         // pixels per world unit (default)

  game?.init();
}

/** Called every frame (60 fps target) — game logic + input handling */
function gameUpdate() {
  if (!game?.running) return;
  game.update();
}

/** Called after physics/object updates — good for camera tracking, UI logic */
function gameUpdatePost() {
  game?.updatePost();
}

/** Called before objects are rendered — draw backgrounds, tilemaps */
function gameRender() {
  game?.render();
}

/** Called after objects are rendered — draw HUD elements, overlays in screen space */
function gameRenderPost() {
  game?.renderPost();
}
