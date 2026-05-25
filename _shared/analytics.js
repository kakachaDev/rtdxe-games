/**
 * Analytics — thin wrapper over Yandex Metrica.
 *
 * Usage:
 *   import analytics from '../_shared/analytics.js';
 *   analytics.init(cfg.analytics?.ymCounterId);
 *   analytics.track('level_complete', { level: 5, time: 42 });
 *
 * If counterId is 0 / falsy — all calls are silent no-ops.
 * Set `analytics.ymCounterId` in your game's config.json to activate.
 */

let _id = 0;

const analytics = {
  init(counterId) {
    if (!counterId) return;
    _id = counterId;
    window.ym = window.ym || function() { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = 1 * new Date();
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(s);
    window.ym(_id, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
    });
  },

  /** Fire a named goal with optional params object. */
  track(event, params) {
    if (!_id || typeof window.ym !== 'function') return;
    window.ym(_id, 'reachGoal', event, params || {});
  },
};

export default analytics;
