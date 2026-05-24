/**
 * RTDxE Loading Screen
 * Usage:
 *   import loader from './_shared/loader.js';
 *   loader.setProgress(0.5);   // 0..1
 *   await loader.complete();   // fades out, calls Bridge.game.ready()
 */

const STYLE = `
  #rtdxe-loader {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: #0a0a0f;
    font-family: 'Segoe UI', system-ui, sans-serif;
    transition: opacity 0.4s ease;
  }
  #rtdxe-loader.hidden { opacity: 0; pointer-events: none; }

  #rtdxe-loader .brand {
    color: #fff;
    font-size: clamp(1rem, 3vw, 1.4rem);
    font-weight: 700;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    margin-bottom: 0.3em;
    opacity: 0.9;
  }
  #rtdxe-loader .brand span {
    color: #6c63ff;
  }
  #rtdxe-loader .game-name {
    color: #aaa;
    font-size: clamp(0.7rem, 2vw, 0.9rem);
    letter-spacing: 0.1em;
    margin-bottom: 2.5em;
  }
  #rtdxe-loader .bar-wrap {
    width: min(280px, 60vw);
    height: 4px;
    background: #1e1e2e;
    border-radius: 2px;
    overflow: hidden;
  }
  #rtdxe-loader .bar-fill {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #6c63ff, #a78bfa);
    border-radius: 2px;
    transition: width 0.2s ease;
  }
  #rtdxe-loader .bar-pct {
    color: #555;
    font-size: 0.7rem;
    margin-top: 0.6em;
    letter-spacing: 0.05em;
  }
`;

function inject(gameName = '') {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'rtdxe-loader';
  el.innerHTML = `
    <div class="brand"><span>RTD</span>xE</div>
    <div class="game-name">${gameName}</div>
    <div class="bar-wrap"><div class="bar-fill" id="rtdxe-bar"></div></div>
    <div class="bar-pct" id="rtdxe-pct">0%</div>
  `;
  document.body.appendChild(el);
  return el;
}

let _el = null;
let _bar = null;
let _pct = null;
let _bridgeReady = null;
let _progress = 0;

const loader = {
  init(gameName = '') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._mount(gameName));
    } else {
      this._mount(gameName);
    }
    return this;
  },

  _mount(gameName) {
    _el = inject(gameName);
    _bar = document.getElementById('rtdxe-bar');
    _pct = document.getElementById('rtdxe-pct');
  },

  setProgress(value) {
    _progress = Math.min(1, Math.max(0, value));
    const pct = Math.round(_progress * 100);
    if (_bar) _bar.style.width = pct + '%';
    if (_pct) _pct.textContent = pct + '%';
  },

  setBridgeReady(fn) {
    _bridgeReady = fn;
  },

  complete() {
    return new Promise(resolve => {
      this.setProgress(1);
      setTimeout(() => {
        if (_bridgeReady) _bridgeReady();
        if (_el) {
          _el.classList.add('hidden');
          _el.addEventListener('transitionend', () => {
            _el.remove();
            resolve();
          }, { once: true });
        } else {
          resolve();
        }
      }, 150);
    });
  },
};

export default loader;
