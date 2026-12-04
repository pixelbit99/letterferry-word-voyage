# LETTERFERRY

[![make.fun · Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/pixelbit99/letterferry-word-voyage/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/pixelbit99/letterferry-word-voyage/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**One letter. Two new meanings.**

A small, complete word game about borrowing exactly one letter. Carry it from the left word to the right, then rearrange both shores into the answers to two clues. A single move changes two meanings.

For example, move **S** from **COAST** to **PIN**: make **COAT** (something you wear) and **SPIN** (a dizzy turn). Every letter must find a home.

![A real crossing in LETTERFERRY](screenshots/1-one-letter-two-meanings.jpg)

## Play in seconds

Open **game/index.html** in desktop Chrome. No install, build, account, network, or web server is needed. All scripts and styles are local; there are no downloaded fonts, libraries, analytics, or online dictionaries.

An optional static server, using Node's standard library:

```sh
node serve.mjs
# Open http://127.0.0.1:8080
```

## Your little voyage

- Click one letter in the departure word. The ferry shows your cargo and the right shore adds it.
- Type both clue answers. Use each shore's available letters exactly once, then press **Enter** or **Sail this crossing**.
- A successful crossing explains both transformations. Continue through five crossings and arrive at the final scorecard.
- Each crossing starts at 100 points. Three optional hints reveal the cargo, opening letters, and finally the answers; each costs 20 points. Wrong turns are free. There is no timer and no life counter.
- The next voyage draws a new, deterministic route through 25 original crossings. Difficulty grows from two gentle crossings to two open-water puzzles and a final challenge. Every voyage discovers ten distinct answer words.

The clues determine the intended answers. If a different anagram uses the right letters, the game tells you the letters fit and points you back to the clues. This is an authored puzzle collection, not a test of an unexplained dictionary.

The game supports mouse, keyboard focus and Enter, narrow screens, reduced motion, live feedback, and browser storage being disabled. Your best completed score is stored only on your own device when storage is available.

## Source map

- `game/puzzles.js`: the 25 authored word pairs and clues.
- `game/engine.js`: letter conservation, clue validation, scoring, and seeded route selection.
- `game/voyage.js`: actual play, progressive hints, feedback, voyage completion, and restart.
- `game/style.css`: the paper-and-water visual style and responsive layout.
- `game/index.html`: the game, the always-available field guide, and the original ferry drawing.
- `main.ts`: copies the actual game and screenshots into the grader output and writes its dossier.
- `vendor/makefun-game.ts`: the unchanged house dossier library supplied by the bounty.

## Verify

The rules tests use only Node's standard library:

```sh
node --test tests/rules.test.mjs
```

The browser test requires Playwright as a development tool, not a game dependency:

```sh
node tests/browser.mjs
```

It plays a complete voyage from the real page, tests wrong answers, hints, scoring, replay, cancel/restart, the mobile letter banks, and disabled storage. It records four direct, unedited browser screenshots. Install Playwright locally as a development tool to run this optional test; `FERRY_CHROME` can name an existing Chromium executable.

For the bounty's Node 22.18+ packaging contract:

```sh
MAKEFUN_OUTPUT_DIR=./output node main.ts
```

The game's runtime has no package dependencies. The bounty performs judging on its server; local tests do not predict a rank or reward.

MIT licensed. Built as an original entry for [make.fun's word-game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
