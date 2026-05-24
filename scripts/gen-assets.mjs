#!/usr/bin/env node
/**
 * Generates placeholder icon.svg (512×512) and cover.svg (800×470) for each game.
 * Reads game.meta.json, picks a palette based on genre, writes SVGs to assets/.
 * Updates game.meta.json icon/cover paths to point at the SVGs.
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

// ── Palette per genre (dark → light, gradient top-left → bottom-right) ──────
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

function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wrap text into lines of at most maxChars characters
function wrap(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length > maxChars && line) { lines.push(line); line = w; }
    else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

// ── Icon SVG (512 × 512) ─────────────────────────────────────────────────────
function genIcon(meta, lang) {
  const title = meta.title?.[lang] || meta.title?.en || meta.title?.ru || 'Game';
  const words = title.trim().split(/\s+/);
  // 1 word → first 3 chars;  2+ words → initials of first two
  const abbr = escXml(
    words.length > 1
      ? words.slice(0, 2).map(w => w[0].toUpperCase()).join('')
      : title.slice(0, 3).toUpperCase()
  );
  const [c1, c2] = palette(meta.genres);
  const fontSize = abbr.length > 2 ? 160 : 200;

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
  <text x="256" y="${256 + fontSize * 0.38}"
        font-family="'Segoe UI', Arial, sans-serif"
        font-size="${fontSize}" font-weight="800"
        text-anchor="middle" fill="white" fill-opacity="0.95"
        letter-spacing="-4">${abbr}</text>
</svg>
`;
}

// ── Cover SVG (800 × 470) ────────────────────────────────────────────────────
function genCover(meta, lang) {
  const title   = escXml(meta.title?.[lang]            || meta.title?.en            || 'Game');
  const subtitle= escXml(meta.shortDescription?.[lang]  || meta.shortDescription?.en || '');
  const [c1, c2] = palette(meta.genres);

  const titleLines   = wrap(title,    20);
  const subLines     = wrap(subtitle, 50).slice(0, 2);

  const titleFontSize = titleLines.some(l => l.length > 14) ? 52 : 62;
  const titleLineH    = titleFontSize * 1.2;
  const blockH        = titleLines.length * titleLineH + (subLines.length ? subLines.length * 36 + 16 : 0);
  const blockTop      = (470 - blockH) / 2;

  const titleSvg = titleLines.map((l, i) =>
    `  <text x="400" y="${blockTop + titleFontSize + i * titleLineH}"
        font-family="'Segoe UI', Arial, sans-serif" font-size="${titleFontSize}"
        font-weight="800" text-anchor="middle" fill="white">${escXml(l)}</text>`
  ).join('\n');

  const subTop = blockTop + titleLines.length * titleLineH + 20;
  const subSvg = subLines.map((l, i) =>
    `  <text x="400" y="${subTop + 30 + i * 36}"
        font-family="'Segoe UI', Arial, sans-serif" font-size="26"
        text-anchor="middle" fill="white" fill-opacity="0.65">${escXml(l)}</text>`
  ).join('\n');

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
  <rect x="0" y="400" width="800" height="70" fill="black" fill-opacity="0.18"/>
${titleSvg}
${subSvg}
  <text x="400" y="448"
        font-family="'Segoe UI', Arial, sans-serif" font-size="18"
        text-anchor="middle" fill="white" fill-opacity="0.35"
        letter-spacing="5">RTDxE</text>
</svg>
`;
}

// ── Main ─────────────────────────────────────────────────────────────────────
const force   = process.argv.includes('--force');
const langArg = (() => { const i = process.argv.indexOf('--lang'); return i >= 0 ? process.argv[i+1] : 'ru'; })();
const only    = process.argv.slice(2).find(a => !a.startsWith('-'));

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

  let metaDirty = false;

  if (force || !fs.existsSync(iconPath)) {
    fs.writeFileSync(iconPath, genIcon(meta, langArg));
    console.log(`  ✓ icon  ${name}/assets/icon.svg`);
  } else {
    console.log(`  – icon  ${name}/assets/icon.svg (exists, skipped)`);
  }

  if (force || !fs.existsSync(coverPath)) {
    fs.writeFileSync(coverPath, genCover(meta, langArg));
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
