# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/chenlinxi890-spec/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/chenlinxi890-spec/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing day in the browser: three waters (dawn Reed Shallows, dusk
Lantern Pier, midnight Deep Moonpool), ten original species, cast charging,
nibble-versus-bite timing, a tension-and-runs reel fight, a catch log, and a
pier shop that turns the day's fish into better bait, rods and line.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Mouse aims, hold Space (or mouse) to charge a cast and release to throw.
Strike when the bobber drags under, hold to reel keeping line tension in the
green, turn a fish's runs with A/D, log with L, shop with B, spots on 1/2/3.

The game is static files under `game/` with no build step and no network
requests; all art is canvas-drawn and all sound is synthesized WebAudio.
`main.ts` hands the game in by copying `game/` and `screenshots/` to
`/output` and writing the dossier with the vendored make.fun library.
