/**
 * RTDxE Cartridge Loading Screen
 * Usage:
 *   loader.init('My Game');         // call early (auto-mounts on DOMContentLoaded)
 *   loader.setProgress(0..1);
 *   await loader.complete();        // fades out + calls Bridge.game.ready()
 */

const STYLE = `
  #rtdxe-loader {
    position: fixed; inset: 0; z-index: 9999;
    display: flex; align-items: center; justify-content: center;
    background: #05070a;
    font-family: 'Courier New', monospace;
    transition: opacity 0.45s ease;
    overflow: hidden;
  }
  #rtdxe-loader.hidden { opacity: 0; pointer-events: none; }

  /* floating gradient blobs */
  #rtdxe-grad-layer {
    position: absolute; inset: 0; pointer-events: none; z-index: 0;
  }
  .rtdxe-blob {
    position: absolute; border-radius: 50%;
    filter: blur(180px); will-change: transform;
  }

  /* particles */
  .rtdxe-particle {
    position: fixed; bottom: -50px; pointer-events: none; z-index: 1;
    animation: rtdxe-float linear forwards;
    opacity: 0;
  }
  @keyframes rtdxe-float {
    0%   { transform: translateY(0) rotate(0deg); opacity: 0; }
    8%   { opacity: 0.55; }
    80%  { opacity: 0.3; }
    100% { transform: translateY(-120vh) rotate(360deg); opacity: 0; }
  }

  /* cartridge */
  #rtdxe-cart {
    position: relative; z-index: 10;
    width: min(380px, calc(100vw - 32px));
    background: rgba(28,30,42,0.94);
    border-radius: 14px 14px 0 0;
    box-shadow: 0 22px 40px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.07);
  }
  #rtdxe-groove {
    background: #111118; height: 18px; width: 62%;
    margin: 0 auto; border-radius: 0 0 22px 22px;
    box-shadow: inset 0 4px 7px rgba(0,0,0,0.55);
    position: relative; top: -1px;
  }
  #rtdxe-label {
    background: rgba(32,34,46,0.96);
    margin: 18px 18px 22px;
    padding: 20px 16px;
    border-radius: 8px;
    box-shadow: inset 0 0 0 1px #44445a, 0 4px 10px rgba(0,0,0,0.3);
    min-height: 130px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  #rtdxe-game-name {
    font-size: clamp(18px, 5vw, 24px); font-weight: bold;
    color: #f0f0f0; text-align: center; letter-spacing: 2px;
    text-transform: uppercase; margin-bottom: 14px;
    text-shadow: 0 0 8px rgba(0,184,169,0.3);
  }
  .rtdxe-meta { font-size: 12px; color: #a0a0b8; margin-bottom: 5px; }
  .rtdxe-meta strong { color: #00e6d0; font-weight: normal; }
  #rtdxe-status-msg { color: #b8da55; font-size: 12px; }
  #rtdxe-progress-section {
    padding: 16px 18px 12px;
    background: #181a24;
  }
  #rtdxe-bar-row {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;
  }
  #rtdxe-bar-wrap {
    background: #0a0a10; height: 2px; border-radius: 30px; overflow: hidden;
    box-shadow: inset 0 1px 3px #000;
  }
  #rtdxe-bar {
    width: 0%; height: 100%;
    background: linear-gradient(90deg, #00b8a9, #00e6d0, #b8ff00);
    border-radius: 30px; transition: width 0.22s ease;
    box-shadow: 0 0 8px #00b8a9;
  }
  #rtdxe-pct { font-size: 11px; color: #00e6d0; font-weight: bold; letter-spacing: 1px; }
`;

const STATUS_MSGS = [
  '[LOAD] Initializing...',
  '[UNPACK] Loading assets...',
  '[BUILD] Building world...',
  '[SYNC] Syncing state...',
  '[READY] Almost there...',
  '[OK] Ready!',
];

const PARTICLES = ['🎮','👾','💾','⚡','◆','■','●','▀','🕹️','📀'];
const BLOB_CFGS = [
  { color:'#00b8a9,#004d40', size:750, x:10, y:20, sx:0.3, sy:0.2, op:0.32 },
  { color:'#d500ff,#4a0072', size:700, x:70, y:60, sx:-0.25,sy:0.35,op:0.28 },
  { color:'#ff6b35,#b22c00', size:820, x:40, y:80, sx:0.2, sy:-0.3,op:0.36 },
  { color:'#00e5ff,#006064', size:480, x:85, y:15, sx:-0.35,sy:-0.2,op:0.3 },
  { color:'#bfff00,#3e4d00', size:900, x:25, y:45, sx:0.15,sy:0.25,op:0.26 },
];

function _inject(gameName = '') {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'rtdxe-loader';

  // Gradient layer
  const gradLayer = document.createElement('div');
  gradLayer.id = 'rtdxe-grad-layer';
  const blobs = BLOB_CFGS.map(cfg => {
    const d = document.createElement('div');
    d.className = 'rtdxe-blob';
    d.style.background = `radial-gradient(circle, ${cfg.color})`;
    d.style.width = cfg.size + 'px';
    d.style.height = cfg.size + 'px';
    d.style.left = cfg.x + '%';
    d.style.top  = cfg.y + '%';
    d.style.opacity = cfg.op;
    d.style.transform = 'translate(-50%,-50%)';
    gradLayer.appendChild(d);
    return { el: d, ...cfg, cx: cfg.x, cy: cfg.y, scaleDir: 1 };
  });
  el.appendChild(gradLayer);

  // Animate blobs
  ;(function animBlobs() {
    blobs.forEach(b => {
      b.cx += b.sx * 0.08; b.cy += b.sy * 0.08;
      if (b.cx > 95) b.sx = -Math.abs(b.sx);
      if (b.cx < 5)  b.sx =  Math.abs(b.sx);
      if (b.cy > 90) b.sy = -Math.abs(b.sy);
      if (b.cy < 5)  b.sy =  Math.abs(b.sy);
      b.el.style.left = b.cx + '%';
      b.el.style.top  = b.cy + '%';
      const opa = b.op + Math.sin(Date.now() * 0.0008 + b.size) * 0.1;
      b.el.style.opacity = Math.min(0.55, Math.max(0.15, opa));
    });
    if (document.getElementById('rtdxe-loader')) requestAnimationFrame(animBlobs);
  })();

  // Particles
  const spawnParticle = () => {
    if (!document.getElementById('rtdxe-loader')) return;
    const p = document.createElement('div');
    p.className = 'rtdxe-particle';
    p.textContent = PARTICLES[Math.floor(Math.random() * PARTICLES.length)];
    const dur = 7 + Math.random() * 9;
    p.style.cssText = `
      left:${Math.random() * 100}%;
      bottom:${Math.random() * 40}%;
      font-size:${20 + Math.random() * 24}px;
      animation-duration:${dur}s;
      color:${['#00b8a9','#d500ff','#ff6b35','#00e5ff','#bfff00'][Math.floor(Math.random()*5)]};
    `;
    el.appendChild(p);
    setTimeout(() => p.remove(), dur * 1000 + 200);
  };
  const pInterval = setInterval(spawnParticle, 200);

  // Cartridge
  const cart = document.createElement('div');
  cart.id = 'rtdxe-cart';
  cart.innerHTML = `
    <div id="rtdxe-groove"></div>
    <div id="rtdxe-label">
      <div id="rtdxe-game-name">${gameName || 'Loading'}</div>
      <div>
        <div class="rtdxe-meta"><strong>By:</strong> RTDxE</div>
        <div id="rtdxe-status-msg">[LOAD] Initializing...</div>
      </div>
    </div>
    <div id="rtdxe-progress-section">
      <div id="rtdxe-bar-row">
        <span id="rtdxe-pct">0%</span>
      </div>
      <div id="rtdxe-bar-wrap"><div id="rtdxe-bar"></div></div>
    </div>
  `;
  el.appendChild(cart);
  document.body.appendChild(el);

  return { el, pInterval };
}

let _state = null;
let _progress = 0;
let _bridgeReady = null;

function _updateStatus(pct) {
  const idx = Math.min(Math.floor(pct / 18), STATUS_MSGS.length - 1);
  const el = document.getElementById('rtdxe-status-msg');
  if (el) el.textContent = STATUS_MSGS[idx];
}

const loader = {
  init(gameName = '') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { _state = _inject(gameName); });
    } else {
      _state = _inject(gameName);
    }
    return this;
  },

  setProgress(value) {
    _progress = Math.min(1, Math.max(0, value));
    const pct = Math.round(_progress * 100);
    const bar = document.getElementById('rtdxe-bar');
    const pctEl = document.getElementById('rtdxe-pct');
    if (bar) bar.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    _updateStatus(pct);
  },

  setBridgeReady(fn) { _bridgeReady = fn; },

  complete() {
    return new Promise(resolve => {
      this.setProgress(1);
      setTimeout(() => {
        if (_bridgeReady) _bridgeReady();
        const el = document.getElementById('rtdxe-loader');
        if (_state?.pInterval) clearInterval(_state.pInterval);
        if (el) {
          el.classList.add('hidden');
          el.addEventListener('transitionend', () => { el.remove(); resolve(); }, { once: true });
        } else {
          resolve();
        }
      }, 180);
    });
  },
};

export default loader;
