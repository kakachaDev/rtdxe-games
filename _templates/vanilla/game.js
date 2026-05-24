/**
 * Game — Canvas2D engine
 * Replace this file's logic with the actual game mechanics.
 */
export class Game {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config;

    this.score = 0;
    this.running = false;
    this.paused = false;
    this._raf = null;
    this._lastTime = 0;
    this._dt = 0;

    this._onScoreChange = null;
    this._onGameOver = null;

    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  // ── Public API ──────────────────────────────────────────────

  start() {
    this.score = 0;
    this.running = true;
    this.paused = false;
    this._lastTime = performance.now();
    this._loop(this._lastTime);
  }

  pause() {
    if (!this.running) return;
    this.paused = true;
    cancelAnimationFrame(this._raf);
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this._lastTime = performance.now();
    this._loop(this._lastTime);
  }

  stop() {
    this.running = false;
    this.paused = false;
    cancelAnimationFrame(this._raf);
  }

  onScoreChange(fn) { this._onScoreChange = fn; }
  onGameOver(fn) { this._onGameOver = fn; }

  // ── Game loop ────────────────────────────────────────────────

  _loop(ts) {
    this._dt = Math.min((ts - this._lastTime) / 1000, 0.1);
    this._lastTime = ts;

    this._update(this._dt);
    this._draw();

    if (this.running && !this.paused) {
      this._raf = requestAnimationFrame(t => this._loop(t));
    }
  }

  _update(_dt) {
    // TODO: game logic here
    // Example: this.score += dt * 10;
    // this._onScoreChange?.(Math.floor(this.score));
  }

  _draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = '#111118';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // TODO: draw game objects here
  }

  // ── Helpers ──────────────────────────────────────────────────

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Keep aspect ratio — choose strategy: fill or 1:1
    const size = Math.min(w, h);
    this.canvas.width = size;
    this.canvas.height = size;
    this.canvas.style.width = size + 'px';
    this.canvas.style.height = size + 'px';
  }
}
