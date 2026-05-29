#!/usr/bin/env node
/**
 * Build all Vite games and deploy dist/ to game root for static serving.
 *
 * After running this script:
 *   - Each game's dist/ is copied into its folder root
 *   - sky-dash/index.html becomes the built Vite bundle entry
 *   - Assets go to sky-dash/_bundle/ (separate from game-art assets/)
 *   - Nginx can continue serving /yg/game-name/ from the game folder root
 *
 * Usage:
 *   node scripts/build-games.mjs              # build all Vite games
 *   node scripts/build-games.mjs sky-dash     # build specific game
 *   node scripts/build-games.mjs --no-deploy  # build only, keep dist/
 */

import { execSync } from 'child_process';
import { readdirSync, statSync, existsSync, cpSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

const ROOT   = resolve(fileURLToPath(import.meta.url), '../../');
const SKIP   = new Set(['_templates', '_shared', 'node_modules', 'scripts', '.github', '.git', '_docs']);
const deploy = !process.argv.includes('--no-deploy');
const target = process.argv.find(a => !a.startsWith('-') && a !== process.argv[1]);

const games = readdirSync(ROOT)
  .filter(name => !SKIP.has(name) && !name.startsWith('.'))
  .filter(name => statSync(join(ROOT, name)).isDirectory())
  .filter(name => existsSync(join(ROOT, name, 'package.json')))
  .filter(name => !target || name === target);

if (games.length === 0) {
  console.error(`No buildable games found${target ? ` matching "${target}"` : ''}.`);
  process.exit(1);
}

console.log(`Building ${games.length} game(s): ${games.join(', ')}\n`);

let ok = 0, fail = 0;

for (const game of games) {
  const gameDir = join(ROOT, game);
  const distDir = join(gameDir, 'dist');

  console.log(`▶ ${game}`);
  try {
    execSync('npm ci --prefer-offline', { cwd: gameDir, stdio: 'inherit' });
    execSync('npm run build',           { cwd: gameDir, stdio: 'inherit' });

    if (deploy) {
      // Merge dist/ into game root (preserves src/, i18n/, assets/, etc.)
      cpSync(distDir, gameDir, { recursive: true, force: true });
      rmSync(distDir, { recursive: true, force: true });
      console.log(`  ✓ deployed to ${game}/\n`);
    } else {
      console.log(`  ✓ built → ${game}/dist/\n`);
    }
    ok++;
  } catch (e) {
    console.error(`  ✗ failed: ${e.message}\n`);
    fail++;
  }
}

const total = ok + fail;
console.log(`Done: ${ok}/${total} succeeded${fail > 0 ? `, ${fail} failed` : ''}.`);
if (fail > 0) process.exit(1);
