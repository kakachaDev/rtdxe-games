export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Game' });
    this._score = 0;
    this._gamesPlayed = 0;
  }

  create() {
    const i18n = this.registry.get('i18n');
    const bridge = this.registry.get('bridge');
    const cfg = this.registry.get('config');

    this._bridge = bridge;
    this._i18n = i18n;
    this._cfg = cfg;

    // Show HUD
    const show = (id) => document.getElementById(id)?.classList.remove('hidden');
    const hide = (id) => document.getElementById(id)?.classList.add('hidden');
    hide('screen-menu', 'screen-tutorial', 'screen-pause', 'screen-gameover');
    show('hud');

    // Pause/resume via bridge events
    bridge.on('pause', () => this._pauseGame());
    bridge.on('resume', () => this._resumeGame());

    // HUD buttons
    document.getElementById('hud-pause').onclick = () => this._pauseGame(true);
    document.getElementById('btn-resume').onclick = () => {
      hide('screen-pause');
      this._resumeGame();
    };
    document.getElementById('btn-menu-from-pause').onclick = () => {
      hide('screen-pause', 'hud');
      show('screen-menu');
      this.scene.restart();
    };
    document.getElementById('btn-restart').onclick = () => {
      hide('screen-gameover');
      this.scene.restart();
    };
    document.getElementById('btn-menu-from-go').onclick = () => {
      hide('screen-gameover', 'hud');
      show('screen-menu');
      this.scene.restart();
    };
    document.getElementById('btn-ad').onclick = async () => {
      await bridge.showRewardedAd(() => {
        // TODO: give bonus
        hide('screen-gameover');
        this.scene.restart();
      });
    };

    // TODO: create game objects here
    this._score = 0;
    this._updateHUD();
  }

  update() {
    // TODO: game logic
  }

  _updateHUD() {
    const t = this._i18n.t.bind(this._i18n);
    document.getElementById('hud-score').textContent = t('game.score', { n: this._score });
  }

  _pauseGame(showScreen = false) {
    this.scene.pause();
    if (showScreen) document.getElementById('screen-pause')?.classList.remove('hidden');
  }

  _resumeGame() {
    document.getElementById('screen-pause')?.classList.add('hidden');
    this.scene.resume();
  }

  _gameOver() {
    const t = this._i18n.t.bind(this._i18n);
    this._gamesPlayed++;

    document.getElementById('go-score').textContent = t('game.score', { n: this._score });
    document.getElementById('screen-gameover')?.classList.remove('hidden');
    document.getElementById('hud')?.classList.add('hidden');

    const n = this._cfg.ads?.interstitialEveryNGames;
    if (n && this._gamesPlayed % n === 0) this._bridge.showAd();
  }
}
