# ember-and-brine

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hamzadln/ember-and-brine/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hamzadln/ember-and-brine/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember & Brine** — a two-player fighting game on the catwalk of a dead foundry. Two salvage
automatons, two health bars, three moves each with their own reach and recovery, a guard you can
read from across the screen, and a best of three rounds that ends with a winner.

Plain static files: no build step, no library, no asset files, no network request. `game/index.html`
opens in a desktop browser and plays.

## The match-up

The two fighters are not reskins of each other. Their numbers are the whole design:

| | Ember (left) | Brine (right) |
| --- | --- | --- |
| jab | 110px reach, 5f start, 8f recover, 6 dmg | 110px reach, 7f start, 10f recover, 5 dmg |
| swing | 154px reach, 11f start, 22f recover, 14 dmg, knocks down | 180px reach, 15f start, 20f recover, 11 dmg, knocks down |
| lunge | 120px reach, 9f start, 17f recover, 9 dmg | 146px reach, 12f start, 19f recover, 8 dmg |
| walk | 300 px/s | 238 px/s |
| guard | leaks: a blocked hit still costs a sliver of health | holds completely |

Ember is quick, short and hits harder: it closes the gap and punishes the recovery. Brine owns
the space with a long sweep and a wall of a guard: it wants Ember to come to it. Reading which
one you are playing is the game.

## Playing it

Two players share one keyboard.

| | walk | jab | swing | lunge | guard |
| --- | --- | --- | --- | --- | --- |
| Ember | `A` `D` | `W` | `S` | `E` | `Shift` |
| Brine | `←` `→` | `↑` | `↓` | `Numpad 3` (`K`) | `Numpad 0` (`L`) |

The mouse starts the match and rematches it. **Right-click** shows the training overlay: each
fighter's reach drawn on the deck, so you can see how far a move really reaches.

A round ends on a knockout or when the 60-second clock runs out — then the fighter with more
health takes it. The match is the best of three.

## Run it

```sh
node serve.ts --port 8080     # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static HTTP server. Add `?shot=duel&seed=1` to watch the
two bots fight a scripted match — the same seed always gives the same frames, which is how the
screenshots in `screenshots/` were taken.

## The code

Each file under `game/src/` does one job:

| file | what it holds |
| --- | --- |
| `config.js` | every tuning number, colour and font |
| `moves.js` | the two fighters and their move tables |
| `fighter.js` | one fighter: its state machine and how a hit lands on it |
| `match.js` | the rounds, the clock, the hit detection, the events |
| `render.js` | drawing the fighters, their poses, their swings and their reach |
| `stage.js` | the foundry, the catwalk, the pit and the heat below |
| `effects.js` | the sparks, the dust and the flashes |
| `hud.js` | health bars, guard meters, clock, move tables, the cards |
| `input.js` | the two players' keys and the mouse |
| `audio.js` | the sounds, synthesised in the browser — no audio files |
| `autopilot.js` | the bots that fight each other in the screenshots |
| `shots.js` | the screenshot scenes |
| `main.js` | the loop and the wiring |

`main.ts` at the root hands the game in: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3fs38rp2&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
