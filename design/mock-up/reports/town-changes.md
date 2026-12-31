# What happens in a town, and how a player is shown it

Branch `claude/town-changes`. It has `claude/towns-on-board` (77ec986, and with it the approved board) merged in.

## What is done

| Piece | Where |
|---|---|
| What there is to see of a step: what arrives, grows, changes, goes; first purchase, good deal, rank, fresh start | `scene/town/changes.ts`, pure |
| When the camera goes, for whom, how long, and what cuts it short | `scene/town/visits.ts`, pure; one lease through `camera/director.ts` |
| The seven angles, the lean towards somebody else's town, the way there and back | `scene/town/flight.ts`, `Coach.ts` (borrows the camera by `camera/loan.ts`, as the journey does) |
| The light and the building under it | `scene/town/beacon/*` |
| All of it running in the game | `scene/town/TownLife.tsx`, fetched once the first town stands |
| Pressing a town, a player's row, "Your town", "Back to the board", "See what has changed" | `TownLife.tsx`, `ui/towns/*`, `ui/players/PlayerRow.tsx` |
| Setting "Show me changes in the towns": everybody's, only mine, none | `settings/TownVisits.tsx` |

- The `deal` show on a space gives way only for what has a building, and only while the owner's town stands on the board. Shares, hotels and the bell keep
  theirs. With no towns (no graphics card, or they could not be fetched) everything is celebrated as before.
- Reduced motion: no visit, nothing rises, a still light comes and goes, and a button jumps to the town for whoever wants to see it.
- A page that arrives late, comes back or was hidden is told of nothing, and has the same towns, because they are drawn from the state alone.
- Nobody is ever taken to see what somebody else has lost, and a sale, a closure or a fall in rank has no light and no message.

## One rule read differently from towns.md, on purpose

Section 7 says that a visit starts only when no card is open. I count a card as open **until it has been answered**. A card that has been bought from stays
up to be read, and bots throw 0.6 seconds after it closes. Over the recorded game of 53 rounds (corrected by `town-changes-mend`: the seconds away now have the way home
in them, and news that comes already taken counts as open):

| | Card open until it goes | Until it is answered |
|---|---|---|
| Visits that last 2.5 s or more | 0, 0, 0 and 1, of 18 to 22 | 19 to 25, of 27 to 34 |
| Seconds away from the board, in a game of 29 minutes | 31 to 39 | 101 to 126 |

It is the same reason for which journey.md changed its rule after review C5. To go back, change `isOpen` in `visits.ts`. Also, somebody who has **asked** to
look round is not called home by another player's dice or card, only by their own turn, a question, a vote, a pause or their clock.

## What was looked at

In Chrome 159 drawn in software (SwiftShader), so shapes and light were judged, **not smoothness**: it ran at 1 to 20 pictures a second.

- **On the test stand** (`tools/towns/arrive.mjs`, High, Medium and Low): a purchase from 0.2 to 3.3 s, a sale, works done, the still light, two towns at once, all
  seven angles, the whole town, and the lean on a laptop and an upright phone.
- **In the real page**, with a state handed to it as the server would: my purchase, somebody else's, pressing "Your town", and reduced motion, in windows from
  1200 x 750 down to 740 x 380 and 390 x 780. All of these on Low, with one press on High and one lean on Medium. The console had no errors.

Mended after looking: the light was pale and hard-edged, and blinding on Low; the lit edge of the walls was white; a finished building kept its old roof inside its new
walls; roofs in front hid the block; the lean lost the board; the first visit stopped facing open sea; the bar covered the race, the money or the side column.

Not looked at in a browser: dragging and pinching at a town, the hover label, a fresh start, a float, Ultra, and any real graphics card.

## How it joins Towns.tsx

`beacon/onBoard.ts` is the only file that knows the handle. It uses `raise`, `hold`, `askNear`, `watch`, `shown`, `block` and `whereIs`, and nothing in the towns' files was
changed. `GameCanvas.tsx` has one more line, `<LifeInTowns />`.

**In the game a building comes up out of the ground in one piece, at every level.** The approved look, laid course by course with a bright edge, then the roof, then the
lamps, is built and works on the test stand (`beacon/Rising.ts`, with `arrival` in the preset), but needs more than the handle offers. To have it:

1. `Shown` in `handle.ts` also carries, for the drawing on show, its geometry, `mesh.ranges`, its two pictures and its `TownLight`. The keeper has all of them.
2. `GroundsOnBoard.piece` then makes a `Rising` from ranges 2 + block and 14 + block, keeps the block itself down with `raise(…, 0)`, and hands back at the end.
   `tools/towns/arrival/stand.ts` does just this.

The handle also does not say how high a block is, so `onBoard.ts` goes by its weight (`TOPS`). That decides how far a block sinks and how the camera keeps clear of
roofs. The real height would be better.

## What is left

- The two steps above.
- A new rank: the camera stays for it, but the public work is simply there. It is in the bag that everybody shares, so it cannot rise by itself.
- Snags, works and repairs are drawn at once as they end up. The lights going out, the van, the builders arriving and the dust on the washing are not acted.
- No line of text of its own for what others do. The table's log says it already.
- `TownLife` is a file of its own of about 10 KB gzipped, which `npm run budget` does not count. With the 82 KB it does count that is over the 90 KB of towns.md for all the
  towns' code.
- The first visit's pause is remembered for the page, not for good.

## Tests

`changes`, `visits`, `flight`, `follow` and `beacon` beside the code, `ui/towns/towns.test.tsx`, and a line each in `whoMoves` and `occasions`. `visits.test.ts` plays the whole game of 53 rounds as each of
the four players sees it: at most one visit to somebody else's town in a round, none longer than the notes allow, and none while anything moves or waits for them. The game is
`visitsGame.json`, written by `go test ./internal/game -run TownGame -update`.

On 2235567: `npm run typecheck`, `npm test` (2,367 passed, 3 skipped as before), `npm run build` and `npm run budget` pass.

**Check does not pass** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53004059921)). Frontend, backend, infra and vulnerabilities do. Two jobs fail, and neither
is one of the two backend tests that were known to:

- *Simulations:* `TestANormalRace/3_players`. It fails in the same way on `life/world-towns` alone, where this branch began. Nothing here changes a rule.
- *Game:* `npm run smoke` gives up waiting for "reached the flag" or "The last lap". It stops at the same line on `claude/board-layout`, which had none of this work. It has not been run on
  `life/world-towns` by itself. As it stops there, the rest of that whole game has not been seen in a browser with this branch either.
