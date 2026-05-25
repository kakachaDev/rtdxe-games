# Playgama SDK — Integration Guide

Reference for using `_shared/bridge.js` and the underlying Playgama Bridge SDK.

SDK docs: https://wiki.playgama.com/playgama/sdk.md  
CDN: `https://sdk.playgama.com/playgama-bridge.js`

---

## How bridge.js Works

`_shared/bridge.js` is a thin wrapper around the Playgama Bridge SDK that:
- Loads SDK from CDN on `bridge.init()`, falls back to a stub if unavailable (for local dev)
- Fires `pause` / `resume` events on ad show/hide and tab visibility change
- Provides a simple API for saves, ads, language, and leaderboards
- Dev stub shows visual DOM overlay for interstitial/rewarded ads (click to dismiss)

**Always import bridge, never use the global `Bridge` directly.**

### Full API reference

| Method | Description |
|---|---|
| `bridge.init(adsConfig)` | Load SDK, set up visibilitychange, optional sticky banner |
| `bridge.gameReady()` | Signal game is playable (call via `loader.setBridgeReady`) |
| `bridge.getLanguage()` | Returns ISO 639-1 code: `'ru'`, `'en'`, etc. |
| `bridge.saveProgress(data)` | Persist save object |
| `bridge.loadProgress()` | Load save object (null if none) |
| `bridge.onSessionEnd()` | Call on game-over — shows interstitial if cooldown elapsed |
| `bridge.onLevelComplete(n)` | Call on level complete — shows interstitial every N levels |
| `bridge.showRewardedAd(cb)` | Show rewarded ad; `cb()` fires only if watched to end |
| `bridge.submitScore(score)` | Submit score to leaderboard |
| `bridge.on('pause', fn)` | Register pause handler |
| `bridge.on('resume', fn)` | Register resume handler |

---

## Initialization Order (Mandatory)

```js
// 1. Start loader UI (cover is auto-passed by bootstrap.js from assets/cover.svg)
loader.init('My Game', { cover: './assets/cover.svg' });
loader.setProgress(0.1);

// 2. Init bridge (loads SDK, waits for Bridge.init callback)
await bridge.init();
loader.setProgress(0.3);

// 3. Get language AFTER bridge is ready
const lang = bridge.getLanguage();
await i18n.load(lang, import.meta.url);
loader.setProgress(0.5);

// 4. Load config
const cfg = await loadConfig(import.meta.url, defaults);
loader.setProgress(0.7);

// 5. Load game assets here...
loader.setProgress(1.0);

// 6. Signal SDK when game is playable (MANDATORY for Yandex Games)
loader.setBridgeReady(() => bridge.gameReady());
await loader.complete();  // calls gameReady() internally
```

**Never call `bridge.gameReady()` directly** — always via `loader.setBridgeReady()`.  
**Never call `loader.complete()` before assets are loaded.**

---

## Language Detection

```js
const lang = bridge.getLanguage(); // → 'ru' | 'en' | 'tr' | ...
await i18n.load(lang, import.meta.url);
```

If the platform doesn't provide a language (local dev), falls back to `navigator.language`.  
Always have `en.json` as a fallback — it's the default if the detected language has no file.

To add a new language: add `i18n/{code}.json`, no code changes needed.

---

## Saves

Save data must be an object. Keep it small (< 4 KB recommended).

```js
// Save
await bridge.saveProgress({
  bestScore: 1234,
  level: 5,
  settingsSound: true,
  lastPlayed: Date.now(),
});

// Load (returns null if no save exists)
const data = await bridge.loadProgress();
if (data) {
  this.bestScore = data.bestScore ?? 0;
}
```

**What to save:** best score, reached level, settings (sound on/off), any progress that would frustrate the player to lose.  
**What NOT to save:** current game state mid-session (too complex, not required), large data.

In local dev (no SDK), saves go to `localStorage` under key `yg_{key}`.

**localStorage collision fix:** The dev stub uses a single `localStorage` namespace for all games. `_shared/scope-storage.js` patches `Storage.prototype` to scope `yg_*` keys per-game (`yg_progress` → `yg_flag-mines_progress`). Called automatically from `bootstrap.js` before `bridge.init()`. Does not touch `bridge.js`.

---

## Pause / Resume Events

These fire automatically when:
- Tab becomes hidden/visible (`document.visibilitychange`)
- An ad starts/ends

```js
bridge.on('pause', () => {
  myGame.pause();           // pause game loop
  myAudio.pauseAll();       // mute audio
});

bridge.on('resume', () => {
  myGame.resume();
  myAudio.resumeAll();
});
```

**Yandex Games requirement:** sound and gameplay MUST pause during full-screen ads. `bridge.js` fires these events automatically — just hook them up.

---

## Interstitial Ads

Show between game sessions (not mid-game, not at startup):

```js
// In game-over handler, every N games:
this._gamesPlayed++;
const n = cfg.ads.interstitialEveryNGames; // typically 3
if (n && this._gamesPlayed % n === 0) {
  await bridge.showAd(); // automatically fires pause → resume events
}
```

**Rules (Yandex Games):**
- Not at game startup
- Not during active gameplay
- Not more than once per natural break
- The `bridge.on('pause'/'resume')` handlers manage audio/game pause automatically

---

## Rewarded Ads

Only show on explicit user action (button press):

```js
document.getElementById('btn-watch-ad').addEventListener('click', async () => {
  const rewarded = await bridge.showRewardedAd(() => {
    // This callback fires ONLY if user watched to the end
    giveBonus();
  });
  // rewarded === true if watched, false if skipped/failed
});
```

**Rules (Yandex Games):**
- Button must clearly explain what the reward is: "Watch ad → +1 life"
- Reward must be optional (never block progress behind a rewarded ad)
- Game state must be preserved after ad ends

---

## Playgama Platform Detection

The bridge works on multiple platforms (Yandex Games, VK Play, CrazyGames, etc.). You generally don't need to branch by platform, but if needed:

```js
// Available after bridge.init()
const platform = window.PlaygamaBridge?.platform?.id; // 'yandex' | 'vk' | etc.
```

For Yandex Games specifically, `Bridge.player.language` is set to the Yandex interface language.

---

## Leaderboards

Submit the player's score at the end of a level or game session:

```js
// After bridge.init() is complete
await bridge.submitScore(score); // number — higher is better
```

- Calls `B.leaderboard.setScore(score)` on the Playgama SDK.
- In local dev (stub): saves best score to `localStorage` under `yg_leaderboard` and logs it.
- Call once per session, at the natural end point (level complete, game over).
- The SDK typically requires the player to be logged in; bridge silently swallows errors if not.

---

## Local Development (No SDK)

When the SDK fails to load (e.g., file:// or localhost without the CDN), `bridge.js` uses a stub:
- `saveProgress` / `loadProgress` → `localStorage`
- `getLanguage()` → `navigator.language`
- `showAd()` / `showRewardedAd()` → visual DOM overlay (click to dismiss/reward)
- `submitScore()` → saves best to `localStorage`, logs to console
- `gameReady()` → no-op

This means local dev works seamlessly without any SDK setup.

---

## Known Gotchas

| Issue | Cause | Fix |
|---|---|---|
| Game stays on loading screen | `bridge.gameReady()` not called | Ensure `loader.complete()` is reached and `loader.setBridgeReady()` was called |
| Progress not saving | `await` missing on `bridge.saveProgress()` | Always await saves, especially on game over |
| Ad fired mid-game | Interstitial triggered without checking game state | Only show ads from game-over or menu screens |
| Language wrong | `bridge.getLanguage()` called before `bridge.init()` | Always init bridge first |
| Rewarded ad gives reward on close | Callback placed after `showRewardedAd()` instead of inside it | Reward callback is the argument to `showRewardedAd(callback)` |
| Interstitial fires before game-over screen | `bridge.onSessionEnd()` called immediately on game-over | Call it inside the Restart callback — after player decides to retry |
| Multiple games share same localStorage in dev | `yg_progress` key used by all games via stub | `scope-storage.js` patches Storage.prototype per-game; auto-applied by `bootstrap.js` |

---

## Analytics (Yandex Metrica)

`_shared/analytics.js` — тонкая обёртка над Яндекс.Метрикой. Активируется через `config.json`:

```json
"analytics": { "ymCounterId": 12345678 }
```

Если ID = 0 — полный no-op (ничего не загружается, все `track()` молча игнорируются).  
`bootstrap.js` вызывает `analytics.init(cfg.analytics?.ymCounterId)` автоматически.

```js
import { analytics } from '../_shared/bootstrap.js';

// Fire a named goal with optional params
analytics.track('level_complete', { level: 5, time: 42, score: 1200 });
analytics.track('level_fail',     { level: 5, score: 800 });
analytics.track('level_start',    { level: 6 });
analytics.track('revive_used',    { level: 5 });
```

Создать счётчик: **metrika.yandex.ru** → добавить счётчик → домен → получить ID.
