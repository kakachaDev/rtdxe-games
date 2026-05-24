/**
 * External config loader
 * Usage:
 *   import { loadConfig } from './_shared/config-loader.js';
 *   const cfg = await loadConfig(import.meta.url, { speed: 5 });
 *   // Loads ./config.json relative to game, merges over defaults
 */

/**
 * @param {string} base   Base URL (pass import.meta.url from the game's main file)
 * @param {object} defaults  Default values merged under config.json
 * @returns {Promise<object>}
 */
export async function loadConfig(base, defaults = {}) {
  let url;
  if (base instanceof URL || (typeof base === 'string' && base.startsWith('http'))) {
    url = new URL('config.json', base).href;
  } else {
    url = (base || '') + 'config.json';
  }
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const external = await res.json();
    return { ...defaults, ...external };
  } catch (e) {
    console.warn('[config] failed to load config.json, using defaults', e);
    return { ...defaults };
  }
}
