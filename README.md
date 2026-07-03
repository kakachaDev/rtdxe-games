# RTDxE Games

A small hub/platform for shipping browser games — the shared runtime and scaffolding behind [Flag Mines](https://github.com/kakachaDev/flag-mines) and [Sky Dash](https://github.com/kakachaDev/sky-dash).

## What's here

- **`_shared/`** — runtime shared by every game: i18n loader, analytics, a `bridge.js` abstraction for platform SDKs (Yandex Games / standalone), config loading, scoped storage
- **`_templates/`** — starter scaffolds for new games in three engines: [LittleJS](https://github.com/KilledByAPixel/LittleJS), [Phaser](https://phaser.io/), and vanilla Canvas — each with its own `config.json`/`game.meta.json`/Vite setup so a new game boots with i18n and analytics wired up from the start
- **`scripts/`** — build tooling: multi-game build (`build-games.mjs`), i18n key-consistency checker (`check-i18n.mjs`), asset/SVG generation
- **`_docs/`** — research notes on engine choice (LittleJS vs Phaser) and the Yandex Games platform/audience

## Why

Building each game from scratch means re-solving i18n, analytics, and platform integration every time. This hub centralizes that so a new game is mostly gameplay code from day one.
