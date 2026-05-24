/**
 * Minimal i18n utility
 * Usage:
 *   import i18n from './_shared/i18n.js';
 *   await i18n.load('en', import.meta.url);  // or pass base path string
 *   i18n.t('menu.play')     // → 'Play'
 *   i18n.t('score', { n: 42 })  // → 'Score: 42'  (if value is 'Score: {n}')
 */

let _strings = {};
let _lang = 'en';

const i18n = {
  get lang() { return _lang; },

  /**
   * @param {string} lang  'en' | 'ru' | ...
   * @param {string} base  Base URL or path prefix (e.g. import.meta.url or './my-game/')
   */
  async load(lang, base) {
    _lang = lang;
    let url;
    if (base instanceof URL || (typeof base === 'string' && base.startsWith('http'))) {
      url = new URL(`i18n/${lang}.json`, base).href;
    } else {
      url = (base || '') + `i18n/${lang}.json`;
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      _strings = await res.json();
    } catch (e) {
      console.warn(`[i18n] failed to load ${url}`, e);
      _strings = {};
    }
  },

  /**
   * Translate key. Supports dot notation and {placeholder} substitution.
   * @param {string} key
   * @param {Record<string,string|number>} [vars]
   */
  t(key, vars) {
    let val = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), _strings);
    if (val === undefined) {
      console.warn(`[i18n] missing key: ${key}`);
      return key;
    }
    if (vars) {
      val = val.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
    }
    return val;
  },
};

export default i18n;
