/**
 * UI — HTML overlay controller
 * Wires DOM elements to game events.
 */
export class UI {
  constructor(game, bridge, i18n, config) {
    this.game = game;
    this.bridge = bridge;
    this.t = i18n.t.bind(i18n);
    this.config = config;

    this._soundEnabled = config.audio?.enabledByDefault ?? true;
    this._gamesPlayed = 0;
    this._bestScore = 0;

    this._bind();
    this._applyLocale();
  }

  // ── Screens ──────────────────────────────────────────────────

  showMenu() {
    this._show('screen-menu');
    this._hide('hud');
  }

  showTutorial(onDone) {
    this._tutDone = onDone;
    this._tutStep = 0;
    this._tutSteps = [
      this.t('tutorial.step1'),
      this.t('tutorial.step2'),
      this.t('tutorial.step3'),
    ];
    this._renderTutStep();
    this._show('screen-tutorial');
    this._hide('screen-menu');
  }

  showGame() {
    this._show('hud');
    this._hide('screen-menu', 'screen-tutorial', 'screen-pause', 'screen-gameover');
  }

  showPause() {
    this._show('screen-pause');
  }

  hidePause() {
    this._hide('screen-pause');
  }

  showGameOver(score) {
    document.getElementById('go-score').textContent = this.t('game.score', { n: score });
    this._show('screen-gameover');
    this._hide('hud');
  }

  // ── Locale ───────────────────────────────────────────────────

  _applyLocale() {
    document.getElementById('menu-title').textContent = this.t('game.title');
    document.getElementById('btn-play').textContent = this.t('game.play');
    document.getElementById('btn-sound').textContent = this._soundEnabled
      ? this.t('menu.sound_on') : this.t('menu.sound_off');
    document.getElementById('btn-tut-skip').textContent = this.t('tutorial.skip');
    document.getElementById('btn-tut-next').textContent = this.t('tutorial.next');
    document.getElementById('tut-title').textContent = this.t('tutorial.title');
    document.getElementById('go-title').textContent = this.t('game.game_over');
    document.getElementById('btn-restart').textContent = this.t('game.restart');
    document.getElementById('btn-ad').textContent = this.t('menu.watch_ad');
  }

  // ── Tutorial helpers ─────────────────────────────────────────

  _renderTutStep() {
    const steps = this._tutSteps;
    const i = this._tutStep;
    document.getElementById('tut-step-text').textContent = steps[i];
    document.getElementById('btn-tut-next').textContent =
      i < steps.length - 1 ? this.t('tutorial.next') : this.t('tutorial.start');

    const dots = document.getElementById('tut-dots');
    dots.innerHTML = '';
    steps.forEach((_, idx) => {
      const d = document.createElement('div');
      d.className = 'step-dot' + (idx === i ? ' active' : '');
      dots.appendChild(d);
    });
  }

  // ── HUD ──────────────────────────────────────────────────────

  updateScore(score) {
    document.getElementById('hud-score').textContent = this.t('game.score', { n: score });
  }

  // ── Event bindings ───────────────────────────────────────────

  _bind() {
    // Menu
    document.getElementById('btn-play').addEventListener('click', () => {
      this.showTutorial(() => this._startGame());
    });

    document.getElementById('btn-sound').addEventListener('click', () => {
      this._soundEnabled = !this._soundEnabled;
      document.getElementById('btn-sound').textContent = this._soundEnabled
        ? this.t('menu.sound_on') : this.t('menu.sound_off');
      // TODO: toggle actual audio
    });

    // Tutorial
    document.getElementById('btn-tut-next').addEventListener('click', () => {
      if (this._tutStep < this._tutSteps.length - 1) {
        this._tutStep++;
        this._renderTutStep();
      } else {
        this._hide('screen-tutorial');
        this._tutDone?.();
      }
    });
    document.getElementById('btn-tut-skip').addEventListener('click', () => {
      this._hide('screen-tutorial');
      this._tutDone?.();
    });

    // HUD
    document.getElementById('hud-pause').addEventListener('click', () => {
      this.game.pause();
      this.showPause();
    });
    document.getElementById('hud-sound').addEventListener('click', () => {
      this._soundEnabled = !this._soundEnabled;
      document.getElementById('hud-sound').textContent = this._soundEnabled ? '🔊' : '🔇';
    });

    // Pause
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.hidePause();
      this.game.resume();
    });
    document.getElementById('btn-menu-from-pause').addEventListener('click', () => {
      this.game.stop();
      this.showMenu();
    });

    // Game Over
    document.getElementById('btn-restart').addEventListener('click', () => {
      this._startGame();
    });
    document.getElementById('btn-menu-from-go').addEventListener('click', () => {
      this.showMenu();
    });
    document.getElementById('btn-ad').addEventListener('click', async () => {
      await this.bridge.showRewardedAd(() => {
        // TODO: give bonus, then restart
        this._startGame();
      });
    });

    // Game events
    this.game.onScoreChange(score => this.updateScore(score));
    this.game.onGameOver(score => {
      this._gamesPlayed++;
      if (score > this._bestScore) this._bestScore = score;
      document.getElementById('menu-best').textContent =
        score > 0 ? this.t('game.best', { n: this._bestScore }) : '';
      this.showGameOver(score);

      const { interstitialEveryNGames } = this.config.ads || {};
      if (interstitialEveryNGames && this._gamesPlayed % interstitialEveryNGames === 0) {
        this.bridge.showAd();
      }
    });
  }

  async _startGame() {
    this.showGame();
    this.game.start();
  }

  // ── Helpers ──────────────────────────────────────────────────

  _show(...ids) {
    ids.forEach(id => document.getElementById(id)?.classList.remove('hidden'));
  }
  _hide(...ids) {
    ids.forEach(id => document.getElementById(id)?.classList.add('hidden'));
  }
}
