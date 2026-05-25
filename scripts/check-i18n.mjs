#!/usr/bin/env node
/**
 * Checks that all i18n JSON files in each game have identical key sets.
 * Compares every language file against en.json (or the first file found).
 * Reports missing and extra keys.
 *
 * Usage:
 *   node scripts/check-i18n.mjs            # check all games
 *   node scripts/check-i18n.mjs flag-mines # specific game only
 *
 * Exit code 0 = all OK, 1 = mismatches found.
 */

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv.slice(2).find(a => !a.startsWith('-'));

function flatKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flatKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

const games = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter(e => e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('.'))
  .filter(e => fs.existsSync(path.join(ROOT, e.name, 'i18n')))
  .filter(e => !only || e.name === only);

if (games.length === 0) {
  console.error(only ? `Game "${only}" not found or has no i18n/ folder` : 'No games with i18n/ found.');
  process.exit(1);
}

let totalErrors = 0;

for (const { name } of games) {
  const i18nDir = path.join(ROOT, name, 'i18n');
  const files   = fs.readdirSync(i18nDir).filter(f => f.endsWith('.json')).sort();

  if (files.length < 2) {
    console.log(`  ⚠  ${name}: only ${files.length} language file(s), skipping`);
    continue;
  }

  // Use en.json as reference, fall back to first file
  const refFile = files.includes('en.json') ? 'en.json' : files[0];
  const refPath = path.join(i18nDir, refFile);
  const refKeys = new Set(flatKeys(JSON.parse(fs.readFileSync(refPath, 'utf-8'))));

  let gameOk = true;
  for (const file of files) {
    if (file === refFile) continue;
    const keys    = new Set(flatKeys(JSON.parse(fs.readFileSync(path.join(i18nDir, file), 'utf-8'))));
    const missing = [...refKeys].filter(k => !keys.has(k));
    const extra   = [...keys].filter(k => !refKeys.has(k));

    if (missing.length || extra.length) {
      if (gameOk) { console.log(`\n  ✗ ${name}`); gameOk = false; }
      if (missing.length) console.log(`      ${file} missing keys: ${missing.join(', ')}`);
      if (extra.length)   console.log(`      ${file} extra keys:   ${extra.join(', ')}`);
      totalErrors += missing.length + extra.length;
    }
  }

  if (gameOk) console.log(`  ✓ ${name}`);
}

if (totalErrors > 0) {
  console.log(`\n${totalErrors} i18n error(s) found.`);
  process.exit(1);
} else {
  console.log('\nAll i18n files are in sync.');
}
