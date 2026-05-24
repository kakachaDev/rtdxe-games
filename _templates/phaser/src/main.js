import Phaser from 'phaser';
import { bootstrap, bridge, i18n } from '../../../_shared/bootstrap.js';
import { BootScene } from './scenes/BootScene.js';
import { TutorialScene } from './scenes/TutorialScene.js';
import { GameScene } from './scenes/GameScene.js';

await bootstrap('Game Title', import.meta.url, {
  width: 800,
  height: 600,
  targetFPS: 60,
  ads: {
    interstitialEveryNMinutes: 5,
    interstitialEveryNLevels: 3,
    stickyBannerEnabled: false,
    rewardedMotivation: { enabled: true, reward: 'extra-life' },
  },
}, async ({ cfg }) => {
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
      },
    },
  };

  new Phaser.Game(phaserConfig);
  // Phaser scenes handle pause/resume via bridge events internally
});
