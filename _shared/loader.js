/**
 * RTDxE Cartridge Loading Screen
 * Usage:
 *   loader.init('My Game', { cover: './assets/cover.svg' });
 *   loader.setProgress(0..1);
 *   await loader.complete();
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

  /* depth particles */
  .rtdxe-particle {
    position: fixed; pointer-events: none; z-index: 1;
    animation: rtdxe-float linear forwards;
    opacity: 0;
  }
  @keyframes rtdxe-float {
    0%   { transform: translateY(0) rotate(0deg) scale(1); opacity: 0; }
    8%   { opacity: var(--p-op); }
    80%  { opacity: calc(var(--p-op) * 0.5); }
    100% { transform: translateY(-120vh) rotate(360deg) scale(0.8); opacity: 0; }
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
    margin: 20px 20px 24px;
    padding: 22px 18px;
    border-radius: 8px;
    box-shadow: inset 0 0 0 1px #44445a, 0 4px 10px rgba(0,0,0,0.3);
    height: 180px;
    display: flex; flex-direction: column; justify-content: space-between;
    overflow: hidden;
    position: relative;
  }
  #rtdxe-label-cover {
    position: absolute; inset: 0;
    width: 100%; height: 100%;
    object-fit: cover;
    opacity: 0.30;
    border-radius: 8px;
    pointer-events: none;
  }
  #rtdxe-label-cover.hidden { display: none; }
  #rtdxe-label-inner {
    position: relative; z-index: 1;
  }
  #rtdxe-game-name {
    font-size: clamp(20px, 5vw, 26px); font-weight: bold;
    color: #f0f0f0; text-align: center; letter-spacing: 2px;
    text-transform: uppercase; margin-bottom: 18px;
    text-shadow: 0 0 8px rgba(0,184,169,0.3);
    position: relative; z-index: 1;
  }
  .rtdxe-meta { font-size: 13px; color: #b0b0c0; margin-bottom: 6px; }
  .rtdxe-meta strong { color: #00e6d0; font-weight: normal; }
  #rtdxe-progress-section {
    padding: 20px 20px 12px;
    background: #181a24;
  }
  #rtdxe-bar-row {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;
  }
  #rtdxe-status-msg { color: #bada55; font-size: 13px; font-family: monospace; }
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

// White SVG icon data URIs for depth particles
const PARTICLE_SVGS = [
  // star
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><polygon points='12,2 15.1,8.3 22,9.3 17,14.1 18.2,21 12,17.8 5.8,21 7,14.1 2,9.3 8.9,8.3' fill='white'/></svg>`,
  // diamond
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><polygon points='12,2 22,12 12,22 2,12' fill='white'/></svg>`,
  // triangle
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><polygon points='12,3 22,21 2,21' fill='white'/></svg>`,
  // circle
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='10' fill='white'/></svg>`,
  // hexagon
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><polygon points='12,2 20.5,7 20.5,17 12,22 3.5,17 3.5,7' fill='white'/></svg>`,
  // play button
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><polygon points='5,2 19,12 5,22' fill='white'/></svg>`,
  // cross / plus
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect x='10' y='2' width='4' height='20' fill='white'/><rect x='2' y='10' width='20' height='4' fill='white'/></svg>`,
];

const BLOB_CFGS = [
  { color:'#00b8a9,#004d40', size:750, x:10, y:20, sx:0.3, sy:0.2, op:0.32 },
  { color:'#d500ff,#4a0072', size:700, x:70, y:60, sx:-0.25,sy:0.35,op:0.28 },
  { color:'#ff6b35,#b22c00', size:820, x:40, y:80, sx:0.2, sy:-0.3,op:0.36 },
  { color:'#00e5ff,#006064', size:480, x:85, y:15, sx:-0.35,sy:-0.2,op:0.3 },
  { color:'#bfff00,#3e4d00', size:900, x:25, y:45, sx:0.15,sy:0.25,op:0.26 },
];

// depth: 0=near, 1=mid, 2=far
const DEPTH_CONFIGS = [
  { prob: 0.25, minSize: 22, maxSize: 32, minOp: 0.65, maxOp: 0.85, blur: 0,  minDur: 14, maxDur: 20 },
  { prob: 0.40, minSize: 14, maxSize: 22, minOp: 0.35, maxOp: 0.55, blur: 1,  minDur: 18, maxDur: 26 },
  { prob: 0.35, minSize:  7, maxSize: 14, minOp: 0.12, maxOp: 0.28, blur: 3,  minDur: 22, maxDur: 32 },
];

function _inject(gameName = '', opts = {}) {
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
      b.cx += b.sx * 0.06; b.cy += b.sy * 0.06;
      if (b.cx > 95) b.sx = -Math.abs(b.sx);
      if (b.cx < 5)  b.sx =  Math.abs(b.sx);
      if (b.cy > 90) b.sy = -Math.abs(b.sy);
      if (b.cy < 5)  b.sy =  Math.abs(b.sy);
      b.el.style.left = b.cx + '%';
      b.el.style.top  = b.cy + '%';
      const opa = b.op + Math.sin(Date.now() * 0.0006 + b.size) * 0.08;
      b.el.style.opacity = Math.min(0.55, Math.max(0.15, opa));
    });
    if (document.getElementById('rtdxe-loader')) requestAnimationFrame(animBlobs);
  })();

  // Depth particles
  const spawnParticle = () => {
    if (!document.getElementById('rtdxe-loader')) return;
    // Pick depth
    const rnd = Math.random();
    let depthCfg = DEPTH_CONFIGS[2];
    let cumProb = 0;
    for (const d of DEPTH_CONFIGS) {
      cumProb += d.prob;
      if (rnd < cumProb) { depthCfg = d; break; }
    }
    const size = depthCfg.minSize + Math.random() * (depthCfg.maxSize - depthCfg.minSize);
    const op   = depthCfg.minOp   + Math.random() * (depthCfg.maxOp   - depthCfg.minOp);
    const dur  = depthCfg.minDur  + Math.random() * (depthCfg.maxDur  - depthCfg.minDur);
    const icon = PARTICLE_SVGS[Math.floor(Math.random() * PARTICLE_SVGS.length)];

    const p = document.createElement('img');
    p.src = icon;
    p.className = 'rtdxe-particle';
    p.style.cssText = `
      left:${Math.random() * 100}%;
      bottom:${Math.random() * 30}%;
      width:${size}px; height:${size}px;
      animation-duration:${dur}s;
      filter: brightness(0) invert(1) blur(${depthCfg.blur}px);
      --p-op: ${op};
    `;
    el.appendChild(p);
    setTimeout(() => p.remove(), dur * 1000 + 200);
  };
  const pInterval = setInterval(spawnParticle, 280);

  // Cartridge
  const cart = document.createElement('div');
  cart.id = 'rtdxe-cart';

  const coverHtml = opts.cover
    ? `<img id="rtdxe-label-cover" src="${opts.cover}" alt="" draggable="false">`
    : `<img id="rtdxe-label-cover" class="hidden" alt="">`;

  const versionLine = opts.version
    ? `<div class="rtdxe-meta"><strong>Build:</strong> ${opts.version}</div>`
    : '';

  cart.innerHTML = `
    <div id="rtdxe-groove"></div>
    <div id="rtdxe-label">
      ${coverHtml}
      <div id="rtdxe-game-name">${gameName || 'Loading'}</div>
      <div id="rtdxe-label-inner">
        <div class="rtdxe-meta"><strong>By:</strong> RTDxE</div>
        ${versionLine}
      </div>
    </div>
    <div id="rtdxe-progress-section">
      <div id="rtdxe-bar-row">
        <span id="rtdxe-status-msg">[LOAD] Initializing...</span>
        <span id="rtdxe-pct">0%</span>
      </div>
      <div id="rtdxe-bar-wrap"><div id="rtdxe-bar"></div></div>
    </div>
  `;
  el.appendChild(cart);
  document.body.appendChild(el);

  // Hide cover image if it fails to load
  const coverImg = document.getElementById('rtdxe-label-cover');
  if (coverImg && !coverImg.classList.contains('hidden')) {
    coverImg.onerror = () => coverImg.classList.add('hidden');
  }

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
  init(gameName = '', opts = {}) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { _state = _inject(gameName, opts); });
    } else {
      _state = _inject(gameName, opts);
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

  setVersion(v) {
    let el = document.getElementById('rtdxe-build-line');
    if (!el) {
      const inner = document.getElementById('rtdxe-label-inner');
      if (!inner) return;
      el = document.createElement('div');
      el.id = 'rtdxe-build-line';
      el.className = 'rtdxe-meta';
      inner.appendChild(el);
    }
    el.innerHTML = `<strong>Build:</strong> ${v}`;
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
