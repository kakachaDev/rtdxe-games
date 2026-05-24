/**
 * Playgama Bridge wrapper
 * - Loads SDK from CDN (graceful fallback if unavailable)
 * - Pauses audio/game during ads and on tab blur (Yandex Games requirement)
 * - Provides unified API for saves, ads, language
 *
 * Usage:
 *   import bridge from './_shared/bridge.js';
 *   await bridge.init();
 *   bridge.on('pause', () => myGame.pause());
 *   bridge.on('resume', () => myGame.resume());
 *   const lang = bridge.getLanguage();
 *   await bridge.saveProgress({ level: 3 });
 *   const data = await bridge.loadProgress();
 *   await bridge.showAd('interstitial');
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

// Stub Bridge for local dev / SDK unavailable
const STUB = {
  init: (cb) => { setTimeout(cb, 0); return Promise.resolve(); },
  game: { ready: () => {} },
  player: { language: navigator.language?.split('-')[0] || 'en' },
  storage: {
    get: (k) => Promise.resolve(JSON.parse(localStorage.getItem('yg_' + k) || 'null')),
    set: (k, v) => { localStorage.setItem('yg_' + k, JSON.stringify(v)); return Promise.resolve(); },
  },
  advertisement: {
    showInterstitial: () => Promise.resolve(),
    showRewarded: () => Promise.resolve({ result: 'closed' }),
  },
};

let B = null;
let _initialized = false;

const bridge = {
  on(event, fn) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(fn);
  },

  async init() {
    if (_initialized) return;
    _initialized = true;

    try {
      await loadScript(SDK_URL);
      B = window.PlaygamaBridge || window.Bridge || STUB;
    } catch {
      console.warn('[bridge] SDK unavailable, using stub');
      B = STUB;
    }

    await new Promise(resolve => B.init(resolve));

    // Tab visibility — pause on hide (Yandex Games requirement)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) emit('pause');
      else emit('resume');
    });
  },

  /** Call this when game is fully loaded and ready to play */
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

  async showAd() {
    emit('pause');
    try {
      await B.advertisement.showInterstitial();
    } catch (e) {
      console.warn('[bridge] ad failed', e);
    }
    emit('resume');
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
