# Contributing

Fixes and ideas are welcome. For anything bigger than a small fix, open an issue first, so that nobody spends a weekend on something that will not fit.

## Before you open a pull request

- Read the [rules](docs/RULES.md) and the [design direction](docs/DESIGN.md).
- Run the tests listed in the [README](README.md).
- `backend/internal/game/types.go` and `frontend/src/net/protocol.ts` mirror each other. Change both together.
- Write your own words, names and pictures. Never copy another game's cards, text, artwork or names.

## Improving a model

Better 3D models are especially welcome. Every one is written in code, so there is no modelling program to learn, and small changes count: a truer roof, a nicer tree, a cleaner edge.

- Dreams are in `frontend/src/models/dreams/`, and playing pieces in `frontend/src/pieces/models/`. The [frontend README](frontend/README.md) explains how they are built.
- Work from your own knowledge or from photographs, and do not trace or convert somebody else's model. Leave out brand logos and real people.
- `npm test` checks that a model fits its plot and its triangle limits, so that phones can keep up.
- Add before and after pictures to the pull request. For a dream, `node tools/dreamPictures/shoot.mjs <id>` in `frontend/` draws one.

The models are [free for anybody to use for anything](LICENSE-MODELS.md), and that includes what you add to them.

## What you agree to

The game is free to play, and may be paid for by sponsors. So that this stays possible, by opening a pull request you agree that:

1. The work is yours, or you have the right to contribute it.
2. You keep the copyright in it.
3. You give Flynn Robinson a permanent, worldwide, irrevocable, royalty-free right to use, change, publish and sublicense it, under any
   licence and for any purpose, including commercial ones.
4. Everybody else may use it under this repository's terms: the [code licence](LICENSE.md), the [open licence](LICENSE-MODELS.md)
   for models, or [all rights reserved](LICENSE-ASSETS.md) for artwork, words and sound.
