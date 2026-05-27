/**
 * ui.js — HTML UI overlay controller
 *
 * Controls all DOM screens/HUD over the LittleJS canvas.
 * Bridge integration handles ad scheduling and save/load.
 * Sound is toggled via LittleJS setSoundEnable().
 */

import { setSoundEnable } from 'littlejsengine';

export class UI {
  constructor(game, bridge, i18n, config) {
    this.game   = game;
    this.bridge = bridge;
    this.t      = i18n.t.bind(i18n);
    this.config = config;

    this._soundEnabled  = config.audio?.enabledByDefault ?? true;
    this._gamesPlayed   = 0;
    this._bestScore     = 0;

    this._bind();
    this._applyLocale();
    this._loadBestScore();
  }

  // ── Screens ───────────────────────────────────────────────────

  showMenu() {
    this._show('screen-menu');
    this._hide('hud', 'screen-pause', 'screen-gameover', 'screen-tutorial');
    document.getElementById('menu-best').textContent =
      this._bestScore > 0 ? this.t('game.best', { n: this._bestScore }) : '';
  }

  showTutorial(onDone) {
    this._tutDone  = onDone;
    this._tutStep  = 0;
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
    document.getElementById('go-score').textContent =
      this.t('game.score', { n: score });
    this._show('screen-gameover');
    this._hide('hud');
  }

  // ── HUD ───────────────────────────────────────────────────────

  updateScore(score) {
    document.getElementById('hud-score').textContent =
      this.t('game.score', { n: score });
  }

  // ── Locale ────────────────────────────────────────────────────

  _applyLocale() {
    document.getElementById('menu-title').textContent  = this.t('game.title');
    document.getElementById('btn-play').textContent    = this.t('game.play');
    document.getElementById('btn-tut-skip').textContent = this.t('tutorial.skip');
    document.getElementById('btn-tut-next').textContent = this.t('tutorial.next');
    document.getElementById('tut-title').textContent   = this.t('tutorial.title');
    document.getElementById('go-title').textContent    = this.t('game.game_over');
    document.getElementById('btn-restart').textContent = this.t('game.restart');
    document.getElementById('btn-ad').textContent      = this.t('menu.watch_ad');
    this._updateSoundBtn();
  }

  // ── Tutorial helpers ──────────────────────────────────────────

  _renderTutStep() {
    const steps = this._tutSteps;
    const i     = this._tutStep;
    document.getElementById('tut-step-text').textContent = steps[i];
    document.getElementById('btn-tut-next').textContent =
      i < steps.length - 1 ? this.t('tutorial.next') : this.t('tutorial.start');

    const dots = document.getElementById('tut-dots');
    dots.innerHTML = '';
    steps.forEach((_, idx) => {
      const d = Object.assign(document.createElement('div'), {
        className: 'step-dot' + (idx === i ? ' active' : ''),
      });
      dots.appendChild(d);
    });
  }

  // ── Persistence ───────────────────────────────────────────────

  async _loadBestScore() {
    try {
      const data = await this.bridge.loadProgress();
      if (data?.bestScore) this._bestScore = data.bestScore;
    } catch { /* no saved data yet */ }
  }

  _saveBestScore() {
    this.bridge.saveProgress({ bestScore: this._bestScore }).catch(() => {});
  }

  // ── Private helpers ───────────────────────────────────────────

  _updateSoundBtn() {
    const el = document.getElementById('btn-sound');
    if (el) el.textContent = this._soundEnabled
      ? this.t('menu.sound_on') : this.t('menu.sound_off');
  }

  _toggleSound() {
    this._soundEnabled = !this._soundEnabled;
    setSoundEnable(this._soundEnabled);  // LittleJS global toggle
    this._updateSoundBtn();
    const hudSnd = document.getElementById('hud-sound');
    if (hudSnd) hudSnd.textContent = this._soundEnabled ? '&#128266;' : '&#128263;';
  }

  // ── Event bindings ────────────────────────────────────────────

  _bind() {
    // Menu
    document.getElementById('btn-play').addEventListener('click', () => {
      this.showTutorial(() => this._startGame());
    });
    document.getElementById('btn-sound').addEventListener('click', () => {
      this._toggleSound();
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
      import('littlejsengine').then(({ setPaused }) => setPaused(true));
      this.showPause();
    });
    document.getElementById('hud-sound').addEventListener('click', () => {
      this._toggleSound();
    });

    // Pause
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.hidePause();
      import('littlejsengine').then(({ setPaused }) => setPaused(false));
    });
    document.getElementById('btn-menu-from-pause').addEventListener('click', () => {
      this.game.stop();
      import('littlejsengine').then(({ setPaused }) => setPaused(false));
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
        // TODO: grant reward (extra life, continue, etc.)
        this._startGame();
      });
    });

    // Game event hooks
    this.game.onScoreChange(score => this.updateScore(score));
    this.game.onGameOver(score => {
      this._gamesPlayed++;
      if (score > this._bestScore) {
        this._bestScore = score;
        this._saveBestScore();
      }
      this.showGameOver(score);

      // Interstitial ad on game over
      this.bridge.onSessionEnd?.();
    });
  }

  async _startGame() {
    this.showGame();
    this.game.start();
    this.bridge.onLevelComplete?.(this.game.level);
  }

  // ── DOM helpers ───────────────────────────────────────────────

  _show(...ids) {
    ids.forEach(id => document.getElementById(id)?.classList.remove('hidden'));
  }
  _hide(...ids) {
    ids.forEach(id => document.getElementById(id)?.classList.add('hidden'));
  }
}
