# NOVA RING — defend the core

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/1556301539-dot/arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/1556301539-dot/arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original orbital-defense arcade game for the make.fun `best-arcade-game-20261201-2000` bounty. See the bounty: https://make.fun/bounty/best-arcade-game-20261201-2000

## The game

A nova core burns at the centre of the field and the swarm is coming for it.
You ride a turret on the defense ring: aim with the mouse, click or hold
SPACE to fire bolts outward, and keep anything from touching the core.

- **One rule, ten seconds to learn:** point at the nearest threat and shoot it.
- **Escalation:** waves grow in count and speed; drifters, zigzag darts and
  armoured brutes (which split into mites when they die) arrive in mixes that
  change every wave.
- **Scoring pays for risk:** kills chain a combo multiplier (up to x5), and a
  kill made close to the core pays double. A breach resets the combo.
- **Three core integrity:** a breach costs one. Repair cells and overcharge
  pickups drop from kills — grab them with the turret.
- **Complete arcade loop:** title screen, waves with banners, pause, and a
  game-over panel with the final score, wave reached, kills and best score.
- **Feel:** instant restart, same-frame controls, screen shake and a core
  flash on every breach so each death has a visible reason.
- **Sound:** every effect is synthesized with WebAudio — no audio files, no
  network requests. The game is plain static files under `game/`.

## Controls

- Mouse — aim the turret (it rides the ring)
- Click / SPACE — fire (hold to keep firing)
- Arrow keys / A D — rotate the turret
- P / Esc — pause
- SPACE / click — start, resume, play again

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand it in (writes `game/` + `screenshots/` + `dossier.json` to `out/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored `vendor/makefun-game.ts`.
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning + palette), `random.js` (seeded RNG), `world.js`
  (simulation: spawn, waves, collisions, scoring), `input.js` (mouse +
  keyboard), `render.js` (canvas drawing, HUD, screens), `audio.js`
  (WebAudio synth), `shots.js` (screenshot autopilot), `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game's own code (cover first).
- `shots.json` — the four staged scenes used to take them.
