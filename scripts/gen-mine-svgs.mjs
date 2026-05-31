// Generates per-theme mine SVG sprites → flag-mines/assets/mines/{id}-{variant}.svg
// Run once: node scripts/gen-mine-svgs.mjs
import { THEMES } from '../flag-mines/src/themes.js';
import { writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '../flag-mines/assets/mines');
mkdirSync(OUT, { recursive: true });

// ─── Shape builders ────────────────────────────────────────────────────────

function bomb(color, _accent, _bg) {
  // Naval mine: round body + 6 contact horns + fuse + spark
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- 6 contact horns (shafts) -->
  <g stroke="${color}" stroke-width="8" stroke-linecap="round">
    <line x1="72" y1="50" x2="86" y2="50"/>
    <line x1="61" y1="69" x2="69" y2="82"/>
    <line x1="39" y1="69" x2="31" y2="82"/>
    <line x1="28" y1="50" x2="14" y2="50"/>
    <line x1="39" y1="31" x2="31" y2="18"/>
    <line x1="61" y1="31" x2="69" y2="18"/>
  </g>
  <!-- Horn tip balls -->
  <g fill="${color}">
    <circle cx="89" cy="50" r="5.5"/>
    <circle cx="72" cy="85" r="5.5"/>
    <circle cx="28" cy="85" r="5.5"/>
    <circle cx="11" cy="50" r="5.5"/>
    <circle cx="28" cy="15" r="5.5"/>
    <circle cx="72" cy="15" r="5.5"/>
  </g>
  <!-- Body sphere -->
  <circle cx="50" cy="50" r="22" fill="${color}"/>
  <!-- Glint highlight -->
  <circle cx="41" cy="41" r="7.5" fill="rgba(255,255,255,0.32)"/>
  <circle cx="43" cy="43" r="3.5" fill="rgba(255,255,255,0.55)"/>
  <!-- Fuse rope -->
  <path d="M50,28 Q60,18 66,10" fill="none" stroke="#9a7418" stroke-width="3.5" stroke-linecap="round"/>
  <!-- Spark / flame -->
  <ellipse cx="66" cy="9" rx="5" ry="6.5" fill="#ffc107"/>
  <ellipse cx="66" cy="10" rx="3" ry="4" fill="#fff59d"/>
</svg>`;
}

function skull(color, _accent, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Skull cranium -->
  <path d="M50,12 C26,12 20,36 20,50 C20,62 26,70 34,70 L66,70 C74,70 80,62 80,50 C80,36 74,12 50,12 Z" fill="${color}"/>
  <!-- Eye sockets -->
  <ellipse cx="36" cy="47" rx="9.5" ry="11" fill="${bg}"/>
  <ellipse cx="64" cy="47" rx="9.5" ry="11" fill="${bg}"/>
  <!-- Teeth -->
  <rect x="33" y="68" width="9" height="10" rx="2.5" fill="${color}"/>
  <rect x="45.5" y="68" width="9" height="10" rx="2.5" fill="${color}"/>
  <rect x="58" y="68" width="9" height="10" rx="2.5" fill="${color}"/>
  <!-- Nose cavity -->
  <path d="M46,58 L50,52 L54,58 Z" fill="${bg}"/>
</svg>`;
}

function leaf(color, _accent, _bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Leaf body -->
  <path d="M50,8 C80,22 84,60 50,90 C16,60 20,22 50,8 Z" fill="${color}"/>
  <!-- Center vein -->
  <line x1="50" y1="14" x2="50" y2="84" stroke="rgba(255,255,255,0.28)" stroke-width="3" stroke-linecap="round"/>
  <!-- Side veins -->
  <g stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-linecap="round">
    <line x1="50" y1="35" x2="34" y2="50"/>
    <line x1="50" y1="50" x2="34" y2="63"/>
    <line x1="50" y1="35" x2="66" y2="50"/>
    <line x1="50" y1="50" x2="66" y2="63"/>
  </g>
  <!-- Shine -->
  <ellipse cx="40" cy="32" rx="6" ry="9" fill="rgba(255,255,255,0.22)" transform="rotate(-15 40 32)"/>
</svg>`;
}

function anchor(color, _accent, _bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Ring -->
  <circle cx="50" cy="22" r="12" fill="none" stroke="${color}" stroke-width="7.5"/>
  <!-- Shaft -->
  <line x1="50" y1="34" x2="50" y2="76" stroke="${color}" stroke-width="7.5" stroke-linecap="round"/>
  <!-- Crossbar -->
  <line x1="22" y1="45" x2="78" y2="45" stroke="${color}" stroke-width="7.5" stroke-linecap="round"/>
  <!-- Bottom curved arms -->
  <path d="M29,64 A24,20 0 0,0 71,64" fill="none" stroke="${color}" stroke-width="7.5" stroke-linecap="round"/>
  <!-- Arm end balls -->
  <circle cx="25" cy="76" r="6.5" fill="${color}"/>
  <circle cx="75" cy="76" r="6.5" fill="${color}"/>
  <!-- Ring highlight -->
  <circle cx="44" cy="18" r="4" fill="rgba(255,255,255,0.3)"/>
</svg>`;
}

function gem(color, _accent, _bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Main diamond body -->
  <path d="M50,8 L85,42 L50,92 L15,42 Z" fill="${color}"/>
  <!-- Upper crown face (lighter) -->
  <path d="M50,8 L85,42 L50,40 L15,42 Z" fill="rgba(255,255,255,0.22)"/>
  <!-- Left facet shimmer -->
  <path d="M22,30 L32,24 L29,40 Z" fill="rgba(255,255,255,0.45)"/>
  <!-- Top left edge shine -->
  <line x1="15" y1="42" x2="50" y2="8" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/>
</svg>`;
}

function crystal(color, _accent, _bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Hexagonal body -->
  <path d="M50,8 L86,29 L86,71 L50,92 L14,71 L14,29 Z" fill="${color}"/>
  <!-- Upper top face -->
  <path d="M50,8 L86,29 L50,50 L14,29 Z" fill="rgba(255,255,255,0.2)"/>
  <!-- Shine facet -->
  <path d="M24,20 L34,14 L32,30 Z" fill="rgba(255,255,255,0.5)"/>
  <!-- Center line -->
  <line x1="50" y1="50" x2="50" y2="92" stroke="rgba(0,0,0,0.1)" stroke-width="1.5"/>
</svg>`;
}

function flower(color, _accent, _bg) {
  // 5 petals radiating from center
  const petals = [0, 72, 144, 216, 288].map(deg =>
    `<ellipse cx="50" cy="26" rx="11" ry="17" fill="${color}" transform="rotate(${deg} 50 50)"/>`
  ).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${petals}
  <!-- Center circle -->
  <circle cx="50" cy="50" r="16" fill="#ffd700"/>
  <!-- Center highlight -->
  <circle cx="43" cy="43" r="5.5" fill="rgba(255,255,255,0.38)"/>
</svg>`;
}

function lightning(color, _accent, _bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Bolt body -->
  <path d="M60,6 L34,52 L54,52 L40,94 L74,44 L53,44 Z" fill="${color}"/>
  <!-- Upper highlight -->
  <path d="M60,6 L34,52 L54,52 L56,44 L72,44 L68,28 Z" fill="rgba(255,255,255,0.28)"/>
  <!-- Edge glint -->
  <line x1="60" y1="6" x2="34" y2="52" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}

const SHAPES = { bomb, skull, leaf, anchor, gem, crystal, flower, lightning };

// ─── Generate all theme×variant combos ─────────────────────────────────────

let count = 0;
for (const [id, theme] of Object.entries(THEMES)) {
  for (const variant of ['dark', 'light']) {
    const v = theme[variant];
    if (!v) continue;
    const { bombBody, accent } = v.canvas;
    const cellMine = v.canvas.cellMine || '#111';
    const shapeFn = SHAPES[theme.mineShape] || SHAPES.bomb;
    const svg = shapeFn(bombBody, accent, cellMine);
    const fname = `${id}-${variant}.svg`;
    writeFileSync(join(OUT, fname), svg);
    count++;
    console.log(`  ✓ ${fname}`);
  }
}
console.log(`\nGenerated ${count} SVG files → flag-mines/assets/mines/`);
