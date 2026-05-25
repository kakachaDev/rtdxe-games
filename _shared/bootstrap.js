/**
 * Bootstrap helper — handles the mandatory init sequence so games don't have to.
 *
 * Usage:
 *   import { bootstrap, bridge, i18n } from '../_shared/bootstrap.js';
 *
 *   await bootstrap('My Game', import.meta.url, {
 *     ads: { interstitialEveryNMinutes: 5, interstitialEveryNLevels: 3 },
 *   }, async ({ cfg, lang }) => {
 *     // setup game, wire bridge.on('pause'/'resume'), show first screen
 *   });
 *
 * The onReady callback runs after config + bridge + i18n are ready but before
 * loader.complete() — so you can load extra assets and update progress there.
 * loader.complete() is called automatically after onReady resolves.
 */

import loader from './loader.js';
import bridge from './bridge.js';
import i18n from './i18n.js';
import { loadConfig } from './config-loader.js';
import { scopeLocalStorage } from './scope-storage.js';
import analytics from './analytics.js';

export { bridge, i18n, analytics };

/**
 * @param {string} gameName       Display name for the loading screen
 * @param {string} baseUrl        Pass `import.meta.url` from the calling module
 * @param {object} configDefaults Merged with config.json; must include `ads` block
 * @param {function} onReady      Async callback({ cfg, bridge, i18n, lang })
 */
export async function bootstrap(gameName, baseUrl, configDefaults, onReady) {
  const gameDir = new URL('./', baseUrl).href;
  const gameId  = new URL('./', baseUrl).pathname.split('/').filter(Boolean).pop();
  scopeLocalStorage(gameId);

  loader.init(gameName, { cover: gameDir + 'assets/cover.svg' });
  loader.setProgress(0.1);

  const cfg = await loadConfig(baseUrl, configDefaults);
  if (cfg.version) loader.setVersion(cfg.version);
  loader.setProgress(0.3);

  analytics.init(cfg.analytics?.ymCounterId);
  await bridge.init(cfg.ads);
  loader.setProgress(0.5);

  const lang = bridge.getLanguage();
  await i18n.load(lang, baseUrl);
  loader.setProgress(0.7);

  await onReady({ cfg, bridge, i18n, lang });

  loader.setProgress(1.0);
  loader.setBridgeReady(() => bridge.gameReady());
  await loader.complete();
}
