import Phaser from 'phaser';
import loader from '../../../_shared/loader.js';
import bridge from '../../../_shared/bridge.js';
import i18n from '../../../_shared/i18n.js';
import { loadConfig } from '../../../_shared/config-loader.js';
import { BootScene } from './scenes/BootScene.js';
import { TutorialScene } from './scenes/TutorialScene.js';
import { GameScene } from './scenes/GameScene.js';

async function main() {
  loader.init('Game Title');
  loader.setProgress(0.1);

  const cfg = await loadConfig(import.meta.url, {
    width: 800,
    height: 600,
    targetFPS: 60,
    ads: {
      interstitialEveryNMinutes: 5,
      interstitialEveryNLevels: 3,
      stickyBannerEnabled: false,
      rewardedMotivation: { enabled: true, reward: 'extra-life' },
    },
  });
  loader.setProgress(0.3);

  await bridge.init(cfg.ads);
  loader.setProgress(0.5);

  const lang = bridge.getLanguage();
  await i18n.load(lang, import.meta.url);
  loader.setProgress(0.7);

  const phaserConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: cfg.width,
    height: cfg.height,
    backgroundColor: '#111118',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, TutorialScene, GameScene],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('config', cfg);
        game.registry.set('bridge', bridge);
        game.registry.set('i18n', i18n);
        game.registry.set('loader', loader);
      },
    },
  };

  new Phaser.Game(phaserConfig);

  bridge.on('pause', () => {
    // Phaser scenes handle pause via bridge events
  });
}

main();
