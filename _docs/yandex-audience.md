# Yandex Games — Audience & Platform Guide

## Audience Overview

Yandex Games serves primarily **Russia and CIS countries**, with international reach. Key implications for game design:

### Geography & Language
- Primary: Russian-speaking audience (Russia, Belarus, Kazakhstan, Ukraine, etc.)
- Secondary: International (English + other languages)
- **Always ship RU first**, EN as mandatory second
- Use Cyrillic-friendly fonts where custom fonts are used

### Demographics (inferred from platform data)
- **Broad age range**: casual games dominate — design for 12–45 yr old range
- **Mobile-heavy**: a significant portion plays on mobile devices
- **Casual players**: sessions are short (5–15 min), low commitment to learning complex mechanics
- **Desktop & mobile parity**: unlike some platforms, desktop usage remains strong

### Popular Genres on Yandex Games
Based on top-performing categories:
1. **Puzzle / Logic** — Minesweeper variants, match-3, 2048-style, sokoban
2. **Arcade / Action** — Snake, Tetris variants, breakout, endless runners
3. **Card / Board** — Solitaire, mahjong
4. **Idle / Clicker** — Simple progression loops
5. **Word / Trivia** — Better in Russian than other platforms

### Design Recommendations for This Audience
- **Instant understanding**: first 10 seconds must be self-explanatory
- **No tutorials longer than 3 steps**: Russians are impatient with long intros
- **High score / leaderboard motivation**: strong competitive culture
- **Short sessions work well**: games don't need a save system if a run takes < 5 min
- **Bold, readable UI**: many players on mid-range Android devices with small screens
- **Avoid complex English-only UI**: even small Russian strings go a long way
- **Satisfying feedback**: sound effects and visual juice matter more than complex mechanics

---

## Platform Requirements Reminder

From `_docs/playgama-guide.md` and Yandex Games docs:

| Platform | Requirement |
|---|---|
| Desktop | Keyboard + mouse, 2:1 max aspect ratio, no scrollbars |
| Mobile | Fullscreen, touch controls, orientation support |
| TV | Arrow key nav, OK/Back buttons, no purchases, no external links |

**TV support** is optional but increases distribution. Check `game.meta.json → tvSupport: true` and add to `platforms: ["desktop", "mobile", "tv"]`.

---

## Monetization Context

Yandex Games has an active ads ecosystem:
- **Interstitial**: shown between sessions — players are accustomed to it
- **Rewarded video**: high engagement when the reward is meaningful (life, hint, continue)
- **Sticky banner**: low intrusion, add to games where layout permits
- Ad frequency should feel natural — Yandex reviewers check that ads don't interrupt gameplay

---

## Analytics (Console)

After publishing, Yandex Games console provides:
- DAU/MAU, retention
- Geography, gender/age breakdown
- Platform split (desktop / mobile / TV)
- Session duration, plays per user

Use these to inform which games to expand and which mechanics to iterate on.

---

## Useful Links

- Console: https://games.yandex.ru/developer/
- Dev docs: https://yandex.ru/dev/games/doc/ru/
- Requirements: https://yandex.ru/dev/games/doc/ru/concepts/requirements
- Draft fields: https://yandex.ru/dev/games/doc/ru/console/add-new-game/draft
