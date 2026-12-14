# Moonlit Cove — a quiet fishing day

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cassim1030/moonlit-cove/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cassim1030/moonlit-cove/reward.svg)

An entry for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200):
one pier, twelve species, a single day at a time. Cast from the pier, trim
your bait to the depth where the fish you want actually live, hook on the
plunge, and wind in without snapping the line. Sell the catch, buy better
tackle, and come back tomorrow for the species that only bite at dawn or
after dark.

## Play

Static files, no build step, no network: serve `game/` with any static HTTP
server and open `index.html`, or run `node serve.ts` and open
http://localhost:8080.

- Hold **SPACE** (or mouse) to charge a cast, release to throw
- **W / S** trim bait depth; species keep their own depths and hours
- Tap **SPACE** when the bobber plunges and "!" flashes
- Hold to wind in; ease off while the fish surges or the line snaps
- **B** tackle shop · **L** catch log · **←/→** move along the pier · **M** mute
  (or the on-screen shop / log buttons and the sound icon, top-right)

## Layout

- `game/` — the game: `index.html` plus ES modules under `game/src/`
  (`world.js` rules, `species.js` the twelve fish, `gear.js` the shop,
  `render.js` / `panels.js` / `draw-fish.js` painting, `audio.js`
  synthesised sound, `shots.js` screenshot scenes)
- `screenshots/` — four frames of the game itself, cover first
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local play-test server

MIT licensed; see `LICENSE`.
