# best-kart-racer-game-20261222-1600

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/aaa1112-hyl/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/aaa1112-hyl/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

## 🏮 Lantern Bay Grand Prix

A complete, original kart racer set at a dusk festival on the coast. Eight
karts — you in ember orange, starting 5th — race three laps of the Ember Cove
Circuit: harbour wall, lighthouse rise, beach straight, fish-market bend and
a pine-grove S-bend, all under strings of festival lanterns. It is a
pseudo-3D behind-the-kart racer drawn entirely with canvas vector art, with
synthesised WebAudio sound and no external assets or network requests.

## Run it

Double-click **`game/index.html`** — it plays straight from `file://` in a
desktop browser, no server or build step needed.

Prefer a local server? From the repository root:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080/
```

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake |
| A D / ← → | Steer |
| Shift / Space (hold) | Drift — release to spend the charge as a mini-boost |
| E / Enter, or the USE ITEM button | Use the held item |
| P / Esc | Pause |
| R | Restart (works during the countdown too) |
| M | Mute |
| Mouse / touch hold | Hold the left or right third of the track to steer and accelerate; hold the centre to accelerate straight |

Menus are clickable buttons and fully keyboard-navigable (Tab + Enter).

## Features

- **Full race structure** — start grid with 8 distinct karts, countdown
  lights, 3 laps, lap counter, live position (e.g. 3rd of 8), race clock,
  lap and best-lap times, speedometer, standings ticker, minimap with a dot
  per kart, chequered start/finish gantry, and a results board with final
  standings, finish times and race highlights.
- **Items with comebacks** — drive through floating ? cubes to draw from a
  position-weighted roulette: Ember Boost, Homing Spark (spins the kart
  ahead exactly once; it bursts through karts it cannot spin and hunts the
  next one), Kelp Slick dropped behind, Bubble Shield, and the
  Festival Comet for drivers far behind. Leaders draw defence; last place
  can pull the comet. On the results board, "hits" counts spins caused —
  a shield pop or a pass-through does not count.
- **Drifting with intent** — hold drift and steering through a corner to
  charge blue, then orange sparks; release for a tiered mini-boost.
  Charge only builds while genuinely cornering on the road (or the pier):
  straighten up or slide into the sand and the drift settles. Boost pads,
  off-road sand/grass slowdown, gentle kart-to-kart bumps and spin-outs
  complete the feel. The race always ends, too — dawdle long enough after
  the champion finishes and the result is called with you marked DNF.
- **A shortcut to find** — the lantern pier: a narrow plank lane outside the
  long left-hander with its own boost pad, lined with posts that scrape your
  speed if you ride the edge. Rivals take it too, when they dare.
- **Seven rival drivers** with distinct colours, names, temperaments and
  item habits, racing the line with subtle rubber-banding.
- **Original dusk-festival look** — lantern poles, market stalls, grandstand
  crowd, lighthouse with a rotating beam, sea sparkle and a low sun, all
  vector-drawn; engine hum and jingles synthesised with WebAudio.
- **Source split by job** — `game/src/` holds one classic script per job
  (`track-data.js`, `kart-physics.js`, `ai-drivers.js`, `items.js`,
  `renderer.js`, `scenery.js`, `kart-art.js`, `hud.js`, `screens.js`,
  `audio.js`, `input.js`, `race-state.js`, `shots.js`, `config.js`,
  `main.js`), so it runs from `file://` with no modules or build step.
  `?shot=1..4` stages the deterministic scenes used for the screenshots.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
`dossier.json` via `buildDossier` from the kit's `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=fhvxzr4c&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
