#!/usr/bin/env node
/**
 * Generates placeholder icon.svg (512×512) and cover.svg (800×470) for each game.
 * Reads game.meta.json, picks a palette and characteristic shape based on genre.
 * No text — shapes only. Updates game.meta.json icon/cover paths.
 *
 * Usage:
 *   node scripts/gen-assets.mjs            # skip existing files
 *   node scripts/gen-assets.mjs --force    # regenerate all
 *   node scripts/gen-assets.mjs flag-mines # specific game only
 */

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ── Palettes per genre ────────────────────────────────────────────────────────
const PALETTES = {
  puzzle:     ['#2d1b69', '#7c3aed'],
  logic:      ['#0f2744', '#2563eb'],
  arcade:     ['#7c2d12', '#f97316'],
  platformer: ['#052e16', '#16a34a'],
  strategy:   ['#0c2340', '#0ea5e9'],
  casual:     ['#500724', '#e11d48'],
  adventure:  ['#3b1a08', '#d97706'],
  racing:     ['#450a0a', '#ef4444'],
  card:       ['#1a1a2e', '#6366f1'],
  idle:       ['#0d2d0d', '#22c55e'],
  word:       ['#1e1a00', '#eab308'],
  trivia:     ['#120026', '#a855f7'],
  default:    ['#0f0f1a', '#4f46e5'],
};

function palette(genres = []) {
  for (const g of genres) if (PALETTES[g]) return PALETTES[g];
  return PALETTES.default;
}

// ── Shape helpers ─────────────────────────────────────────────────────────────
const f = n => parseFloat(n.toFixed(1));

function starPts(cx, cy, r1, r2, n = 5) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 === 0 ? r1 : r2;
    const a = (i * Math.PI / n) - Math.PI / 2;
    return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  }).join(' ');
}

function hexPts(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * 60 - 30) * Math.PI / 180;
    return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  }).join(' ');
}

// ── Genre shapes ──────────────────────────────────────────────────────────────
// Each fn(cx, cy, size, accent) → SVG elements string

function gridShape(cx, cy, size, accent) {
  const n = 4, gap = f(size * 0.035), cell = f((size - gap * (n - 1)) / n), r = f(cell * 0.18);
  const ox = cx - size / 2, oy = cy - size / 2;
  const open = new Set([1, 3, 4, 6, 9, 11, 12, 14]);
  let g = '<g>';
  for (let i = 0; i < n * n; i++) {
    const col = i % n, row = Math.floor(i / n);
    const x = f(ox + col * (cell + gap)), y = f(oy + row * (cell + gap));
    if (open.has(i)) {
      g += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${r}" fill="white" fill-opacity="0.2"/>`;
    } else {
      g += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${r}" fill="white" fill-opacity="0.06" stroke="white" stroke-opacity="0.2" stroke-width="1.5"/>`;
    }
    if (i === 6) {
      g += `<circle cx="${f(x + cell / 2)}" cy="${f(y + cell / 2)}" r="${f(cell * 0.22)}" fill="${accent}" fill-opacity="0.9"/>`;
    }
  }
  return g + '</g>';
}

function dotsShape(cx, cy, size, accent) {
  const n = 5, spacing = size / (n + 0.5), r = f(spacing * 0.22);
  const ox = f(cx - size / 2 + spacing * 0.75), oy = f(cy - size / 2 + spacing * 0.75);
  const hi = new Set([6, 7, 11, 12, 13]);
  let g = '<g>';
  for (let i = 0; i < n * n; i++) {
    const x = f(ox + (i % n) * spacing), y = f(oy + Math.floor(i / n) * spacing);
    if (hi.has(i)) {
      g += `<circle cx="${x}" cy="${y}" r="${f(r * 1.4)}" fill="${accent}" fill-opacity="0.85"/>`;
    } else {
      g += `<circle cx="${x}" cy="${y}" r="${r}" fill="white" fill-opacity="0.22"/>`;
    }
  }
  return g + '</g>';
}

function platformShape(cx, cy, size, accent) {
  const ph = f(size * 0.07), pr = f(ph * 0.4);
  const plats = [
    [cx - size * 0.5, cy + size * 0.32, size * 0.42, 0.13],
    [cx - size * 0.05, cy + size * 0.04, size * 0.52, 0.2],
    [cx - size * 0.44, cy - size * 0.25, size * 0.38, 0.28],
  ];
  let g = '<g>';
  plats.forEach(([x, y, w, op]) => {
    g += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${ph}" rx="${pr}" fill="white" fill-opacity="${op}"/>`;
  });
  const [px, py] = [plats[2][0], plats[2][1]];
  const cw = f(size * 0.1), ch = f(size * 0.14);
  g += `<rect x="${f(px + size * 0.06)}" y="${f(py - ch)}" width="${cw}" height="${ch}" rx="${f(cw * 0.2)}" fill="${accent}" fill-opacity="0.9"/>`;
  return g + '</g>';
}

function hexShape(cx, cy, size, accent) {
  const r = size * 0.15, d = r * 2.22;
  const positions = [
    [cx, cy],
    ...Array.from({ length: 6 }, (_, i) => {
      const a = i * 60 * Math.PI / 180;
      return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
    }),
  ];
  let g = '<g>';
  positions.forEach(([hx, hy], i) => {
    const pts = hexPts(hx, hy, r);
    if (i === 0) {
      g += `<polygon points="${pts}" fill="${accent}" fill-opacity="0.8" stroke="white" stroke-opacity="0.3" stroke-width="1"/>`;
    } else {
      g += `<polygon points="${pts}" fill="white" fill-opacity="${i % 2 ? 0.08 : 0.15}" stroke="white" stroke-opacity="0.2" stroke-width="1"/>`;
    }
  });
  return g + '</g>';
}

function cardShape(cx, cy, size, accent) {
  const cw = f(size * 0.5), ch = f(size * 0.7), cr = f(size * 0.05);
  const x = f(cx - size * 0.25), y = f(cy - ch / 2);
  return `<g>
    <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${cr}" fill="white" fill-opacity="0.1" transform="rotate(-18,${cx},${cy})"/>
    <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${cr}" fill="${accent}" fill-opacity="0.65"/>
    <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${cr}" fill="white" fill-opacity="0.1" transform="rotate(18,${cx},${cy})"/>
  </g>`;
}

function starShape(cx, cy, size, accent) {
  const pts = starPts(cx, cy, size * 0.48, size * 0.2, 5);
  return `<polygon points="${pts}" fill="${accent}" fill-opacity="0.85" stroke="white" stroke-opacity="0.3" stroke-width="2"/>`;
}

function mountainShape(cx, cy, size, accent) {
  const b = cy + size * 0.38;
  return `<g>
    <polygon points="${f(cx-size*.5)},${f(b)} ${f(cx)},${f(cy-size*.42)} ${f(cx+size*.5)},${f(b)}" fill="white" fill-opacity="0.09"/>
    <polygon points="${f(cx-size*.3)},${f(b)} ${f(cx+size*.2)},${f(cy-size*.28)} ${f(cx+size*.48)},${f(b)}" fill="white" fill-opacity="0.16"/>
    <polygon points="${f(cx-size*.48)},${f(b)} ${f(cx-size*.05)},${f(cy-size*.16)} ${f(cx+size*.28)},${f(b)}" fill="${accent}" fill-opacity="0.5"/>
  </g>`;
}

function chevronShape(cx, cy, size, accent) {
  const items = [
    { ox: cx - size * 0.28, scale: 0.65, op: 0.12, fill: 'white' },
    { ox: cx - size * 0.07, scale: 0.82, op: 0.28, fill: 'white' },
    { ox: cx + size * 0.12, scale: 1.0,  op: 0.9,  fill: accent  },
  ];
  let g = '<g>';
  items.forEach(({ ox, scale, op, fill }) => {
    const h = f(size * 0.35 * scale), w = f(size * 0.18 * scale), sw = f(size * 0.055 * scale);
    g += `<polyline points="${f(ox)},${f(cy-h)} ${f(ox+w)},${cy} ${f(ox)},${f(cy+h)}" fill="none" stroke="${fill}" stroke-opacity="${op}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  });
  return g + '</g>';
}

function gearShape(cx, cy, size, accent) {
  const teeth = 10, r1 = size * 0.44, r2 = size * 0.31, ri = f(size * 0.16);
  const pts = Array.from({ length: teeth * 2 }, (_, i) => {
    const r = i % 2 === 0 ? r1 : r2;
    const a = (i * Math.PI / teeth) - Math.PI / 2;
    return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  }).join(' ');
  return `<g>
    <polygon points="${pts}" fill="white" fill-opacity="0.18" stroke="white" stroke-opacity="0.25" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${ri}" fill="${accent}" fill-opacity="0.75"/>
  </g>`;
}

function blocksShape(cx, cy, size, accent) {
  const n = 4, gap = f(size * 0.03), cell = f((size - gap * (n - 1)) / n);
  const ox = cx - size / 2, oy = cy - size / 2;
  const hi = new Set([0, 3, 5, 6, 9, 10, 12, 15]);
  let g = '<g>';
  for (let i = 0; i < n * n; i++) {
    const x = f(ox + (i % n) * (cell + gap)), y = f(oy + Math.floor(i / n) * (cell + gap));
    g += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${f(cell*.12)}" fill="${hi.has(i) ? accent : 'white'}" fill-opacity="${hi.has(i) ? 0.55 : 0.1}" stroke="white" stroke-opacity="0.15" stroke-width="1"/>`;
  }
  return g + '</g>';
}

function ringsShape(cx, cy, size, accent) {
  const rings = [
    { r: size * 0.46, sw: size * 0.04, op: 0.1 },
    { r: size * 0.34, sw: size * 0.05, op: 0.18 },
    { r: size * 0.21, sw: size * 0.06, op: 0.28 },
    { r: size * 0.09, sw: 0, fill: accent, op: 0.8 },
  ];
  return '<g>' + rings.map(({ r, sw, op, fill }) =>
    fill
      ? `<circle cx="${cx}" cy="${cy}" r="${f(r)}" fill="${fill}" fill-opacity="${op}"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${f(r)}" fill="none" stroke="white" stroke-opacity="${op}" stroke-width="${f(sw)}"/>`
  ).join('') + '</g>';
}

function diamondShape(cx, cy, size, accent) {
  const ds = [
    { r: size * 0.48, fill: 'white', op: 0.07 },
    { r: size * 0.33, fill: 'white', op: 0.13 },
    { r: size * 0.18, fill: accent,  op: 0.75 },
  ];
  return '<g>' + ds.map(({ r, fill, op }) => {
    const pts = `${cx},${f(cy-r)} ${f(cx+r)},${cy} ${cx},${f(cy+r)} ${f(cx-r)},${cy}`;
    return `<polygon points="${pts}" fill="${fill}" fill-opacity="${op}" stroke="white" stroke-opacity="0.12" stroke-width="1.5"/>`;
  }).join('') + '</g>';
}

const GENRE_SHAPES = {
  puzzle: gridShape, logic: gridShape,
  arcade: dotsShape,
  platformer: platformShape,
  strategy: hexShape,
  card: cardShape,
  casual: starShape,
  adventure: mountainShape,
  racing: chevronShape,
  idle: gearShape,
  word: blocksShape,
  trivia: ringsShape,
  default: diamondShape,
};

function shape(genres, cx, cy, size, accent) {
  const fn = (genres || []).map(g => GENRE_SHAPES[g]).find(Boolean) || GENRE_SHAPES.default;
  return fn(cx, cy, size, accent);
}

// ── Icon SVG (512 × 512) ──────────────────────────────────────────────────────
function genIcon(meta) {
  const [c1, c2] = palette(meta.genres);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#g)" rx="72"/>
  <circle cx="430" cy="80"  r="200" fill="white" fill-opacity="0.04"/>
  <circle cx="80"  cy="440" r="160" fill="white" fill-opacity="0.04"/>
  ${shape(meta.genres, 256, 256, 320, c2)}
</svg>
`;
}

// ── Cover SVG (800 × 470) ─────────────────────────────────────────────────────
function genCover(meta) {
  const [c1, c2] = palette(meta.genres);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="470" viewBox="0 0 800 470">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="470" fill="url(#g)"/>
  <circle cx="720" cy="-60" r="320" fill="white" fill-opacity="0.04"/>
  <circle cx="80"  cy="540" r="260" fill="white" fill-opacity="0.04"/>
  ${shape(meta.genres, 400, 235, 370, c2)}
</svg>
`;
}

// ── Main ──────────────────────────────────────────────────────────────────────
const force = process.argv.includes('--force');
const only  = process.argv.slice(2).find(a => !a.startsWith('-'));

const entries = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter(e => e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('.'))
  .filter(e => fs.existsSync(path.join(ROOT, e.name, 'game.meta.json')))
  .filter(e => !only || e.name === only);

if (entries.length === 0) {
  console.error(only ? `Game "${only}" not found or has no game.meta.json` : 'No games found.');
  process.exit(1);
}

let count = 0;
for (const { name } of entries) {
  const dir      = path.join(ROOT, name);
  const metaPath = path.join(dir, 'game.meta.json');
  const meta     = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  const assets   = path.join(dir, 'assets');

  if (!fs.existsSync(assets)) fs.mkdirSync(assets, { recursive: true });

  const iconPath  = path.join(assets, 'icon.svg');
  const coverPath = path.join(assets, 'cover.svg');
  let metaDirty   = false;

  if (force || !fs.existsSync(iconPath)) {
    fs.writeFileSync(iconPath, genIcon(meta));
    console.log(`  ✓ icon  ${name}/assets/icon.svg`);
  } else {
    console.log(`  – icon  ${name}/assets/icon.svg (exists, skipped)`);
  }

  if (force || !fs.existsSync(coverPath)) {
    fs.writeFileSync(coverPath, genCover(meta));
    console.log(`  ✓ cover ${name}/assets/cover.svg`);
  } else {
    console.log(`  – cover ${name}/assets/cover.svg (exists, skipped)`);
  }

  if (meta.icon  !== 'assets/icon.svg')  { meta.icon  = 'assets/icon.svg';  metaDirty = true; }
  if (meta.cover !== 'assets/cover.svg') { meta.cover = 'assets/cover.svg'; metaDirty = true; }
  if (metaDirty) {
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
    console.log(`  ✓ meta  ${name}/game.meta.json updated`);
  }
  count++;
}

console.log(`\nDone — ${count} game(s) processed.`);
