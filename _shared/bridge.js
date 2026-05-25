/**
 * Playgama Bridge wrapper
 * - Loads SDK from CDN (graceful fallback if unavailable)
 * - Pauses audio/game during ads and on tab blur (Yandex Games requirement)
 * - Time-based and level-based interstitial ad scheduling
 *
 * Usage:
 *   import bridge from './_shared/bridge.js';
 *   await bridge.init(config.ads);
 *   bridge.on('pause', () => myGame.pause());
 *   bridge.on('resume', () => myGame.resume());
 *   const lang = bridge.getLanguage();
 *   await bridge.saveProgress({ level: 3 });
 *   const data = await bridge.loadProgress();
 *   bridge.onSessionEnd();          // call on game-over / between sessions
 *   bridge.onLevelComplete(n);      // call when player completes a level
 *   await bridge.showRewardedAd(() => giveReward());
 */

const SDK_URL = 'https://sdk.playgama.com/playgama-bridge.js';

const listeners = { pause: [], resume: [] };

function emit(event) {
  (listeners[event] || []).forEach(fn => fn());
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function _stubAdOverlay(type, resolve) {
  const isRewarded = type === 'rewarded';
  const el = document.createElement('div');
  el.style.cssText = [
    'position:fixed;inset:0;z-index:99999',
    'background:rgba(0,0,0,0.82)',
    'display:flex;flex-direction:column;align-items:center;justify-content:center',
    'font-family:system-ui,sans-serif;color:#fff;gap:16px',
  ].join(';');

  el.innerHTML = `
    <div style="font-size:0.7rem;letter-spacing:2px;opacity:0.5;text-transform:uppercase">Dev stub</div>
    <div style="width:320px;max-width:90vw;aspect-ratio:16/9;background:#1a1a2e;border:2px dashed #6c63ff;
                border-radius:8px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px">
      <div style="font-size:2rem">${isRewarded ? '🎁' : '📢'}</div>
      <div style="font-size:0.9rem;opacity:0.7">${isRewarded ? 'Rewarded Ad' : 'Interstitial Ad'}</div>
    </div>
    ${isRewarded ? `
      <div style="display:flex;gap:10px">
        <button id="_stub_watch" style="padding:10px 24px;background:#6c63ff;color:#fff;border:none;
          border-radius:8px;cursor:pointer;font-size:0.9rem;font-weight:600">Watch ✓</button>
        <button id="_stub_skip" style="padding:10px 24px;background:#333;color:#aaa;border:none;
          border-radius:8px;cursor:pointer;font-size:0.9rem">Skip</button>
      </div>
    ` : `
      <button id="_stub_close" style="padding:10px 28px;background:#333;color:#fff;border:none;
        border-radius:8px;cursor:pointer;font-size:0.9rem">✕ Close</button>
    `}`;

  document.body.appendChild(el);

  const done = (result) => { document.body.removeChild(el); resolve(result); };

  if (isRewarded) {
    el.querySelector('#_stub_watch').onclick = () => done({ result: 'rewarded' });
    el.querySelector('#_stub_skip').onclick  = () => done({ result: 'closed' });
  } else {
    el.querySelector('#_stub_close').onclick = () => done();
  }
}

const STUB = {
  init: (cb) => { setTimeout(cb, 0); return Promise.resolve(); },
  game: { ready: () => {} },
  player: { language: navigator.language?.split('-')[0] || 'en' },
  storage: {
    get: (k) => Promise.resolve(JSON.parse(localStorage.getItem('yg_' + k) || 'null')),
    set: (k, v) => { localStorage.setItem('yg_' + k, JSON.stringify(v)); return Promise.resolve(); },
  },
  advertisement: {
    showInterstitial: () => new Promise(resolve => _stubAdOverlay('interstitial', resolve)),
    showRewarded:     () => new Promise(resolve => _stubAdOverlay('rewarded', resolve)),
    showBanner: () => Promise.resolve(),
    hideBanner: () => Promise.resolve(),
  },
  leaderboard: {
    setScore: (score) => {
      const key = 'yg_leaderboard';
      const prev = JSON.parse(localStorage.getItem(key) || '0');
      if (score > prev) localStorage.setItem(key, String(score));
      console.log('[bridge stub] leaderboard score:', score, '(best:', Math.max(score, prev), ')');
      return Promise.resolve();
    },
  },
};

let B = null;
let _initialized = false;

// Interstitial scheduling state
let _adsConfig = {};
let _lastInterstitialTime = 0;
let _levelsSinceLastAd = 0;
let _adPending = false;

const bridge = {
  on(event, fn) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(fn);
  },

  /**
   * @param {object} adsConfig  From config.json → ads section
   */
  async init(adsConfig = {}) {
    if (_initialized) return;
    _initialized = true;
    _adsConfig = adsConfig;
    _lastInterstitialTime = Date.now();

    try {
      await loadScript(SDK_URL);
      B = window.PlaygamaBridge || window.Bridge || STUB;
    } catch {
      console.warn('[bridge] SDK unavailable, using stub');
      B = STUB;
    }

    await new Promise(resolve => B.init(resolve));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) emit('pause');
      else emit('resume');
    });

    if (adsConfig.stickyBannerEnabled) {
      B.advertisement?.showBanner?.().catch(() => {});
    }
  },

  gameReady() {
    B?.game?.ready();
  },

  getLanguage() {
    const raw = B?.player?.language || navigator.language || 'en';
    return raw.split('-')[0].toLowerCase();
  },

  async saveProgress(data) {
    try {
      await B.storage.set('progress', data);
    } catch (e) {
      console.warn('[bridge] save failed', e);
    }
  },

  async loadProgress() {
    try {
      return await B.storage.get('progress');
    } catch {
      return null;
    }
  },

  /**
   * Call at a natural break (game over, between sessions).
   * Shows interstitial if enough time has passed.
   */
  async onSessionEnd() {
    const minMs = (_adsConfig.interstitialEveryNMinutes ?? 5) * 60 * 1000;
    const elapsed = Date.now() - _lastInterstitialTime;
    if (elapsed >= minMs) {
      await this._showInterstitial();
    }
  },

  /**
   * Call when a level is completed.
   * Shows interstitial every N levels.
   */
  async onLevelComplete(levelNumber) {
    const every = _adsConfig.interstitialEveryNLevels ?? 3;
    _levelsSinceLastAd++;
    if (levelNumber > 0 && _levelsSinceLastAd >= every) {
      await this._showInterstitial();
      _levelsSinceLastAd = 0;
    }
  },

  async _showInterstitial() {
    if (_adPending) return;
    _adPending = true;
    emit('pause');
    try {
      await B.advertisement.showInterstitial();
      _lastInterstitialTime = Date.now();
    } catch (e) {
      console.warn('[bridge] interstitial failed', e);
    }
    emit('resume');
    _adPending = false;
  },

  async submitScore(score) {
    try {
      await B.leaderboard?.setScore?.(score);
    } catch (e) {
      console.warn('[bridge] leaderboard failed', e);
    }
  },

  async showRewardedAd(onRewarded) {
    emit('pause');
    let rewarded = false;
    try {
      const result = await B.advertisement.showRewarded();
      if (result?.result === 'rewarded') {
        rewarded = true;
        onRewarded?.();
      }
    } catch (e) {
      console.warn('[bridge] rewarded ad failed', e);
    }
    emit('resume');
    return rewarded;
  },
};

export default bridge;
