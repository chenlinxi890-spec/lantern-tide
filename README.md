# Lantern Tide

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
