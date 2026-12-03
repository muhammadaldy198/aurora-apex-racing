# AURORA APEX — 4 Circuits · 12 Racers · 3 Laps · Drift-Boost + Slipstream + Nitro

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/muhammadaldy198/aurora-apex-racing/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/muhammadaldy198/aurora-apex-racing/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A complete pseudo-3D night racer that plays offline in a desktop browser
from static files. Four original circuits under the northern lights
(Kestrel Bay, Glasshouse Ring, Cinder Pass, Mirror Fjord), a 12-car field
in four silhouettes (Dart, Wedge, Hammer, Needle), 3 laps a round and a
four-round Aurora Cup with points for the top ten.

Corners reward braking early: carry too much speed in and the car washes
wide. Hold SPACE while steering to drift — the slide charges a boost that
fires on release, and chained drifts charge it faster. Sit in a rival's
wake to build slipstream and slingshot past, spend nitro (N) on the
straights, and watch the timing tower, live minimap and sector gaps.

## Play

Serve `game/` with any static server and open `game/index.html`, or open
the file directly in desktop Chrome. No network requests, no build step.

- ENTER — start race / next round
- ← → or A/D — steer · ↑/W — throttle · ↓/S — brake
- SPACE — drift-boost · N — nitro · R — restart · ESC — menu
- Mouse: hold and move to steer and drive

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/*.js`,
  one module per job: tracks, cars, physics, AI field, road and car
  renderers, HUD, championship screens, procedural audio)
- `screenshots/` — real renders of the game's own code
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

Entered in the make.fun bounty
[Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).
MIT licensed.
