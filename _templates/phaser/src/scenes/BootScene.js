export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Boot' });
  }

  preload() {
    const loader = this.registry.get('loader');
    // Track Phaser asset loading progress
    this.load.on('progress', (value) => {
      loader.setProgress(0.7 + value * 0.3);
    });

    // TODO: preload game assets here
    // this.load.image('player', 'assets/player.png');
    // this.load.audio('bgm', 'assets/bgm.mp3');
  }

  async create() {
    const loader = this.registry.get('loader');
    const bridge = this.registry.get('bridge');

    loader.setBridgeReady(() => bridge.gameReady());
    await loader.complete();

    this.scene.start('Tutorial');
  }
}
