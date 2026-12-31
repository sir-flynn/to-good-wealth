# The players' towns on the board: report

Branch `claude/towns-on-board`, from `life/world-towns`, with all of `claude/board-layout` brought in.

## Done

- **Every player's town stands on the board** (`frontend/src/scene/town/`): `TownsOnBoard.tsx` waits for the board and then fetches `Towns.tsx`, `Keeper.ts` keeps the towns as the game says they are, and `worker.ts` draws them. In `GameCanvas.tsx` it is one import and one line.
- **Only what has changed is drawn again** (`draw/redraw.ts`). A purchase or a sale draws its own block's two pieces. A new rank draws the shared piece and the twelve neighbours as well, and no other block. A child or a hotel draws the shared piece.
- **Handed over in small parts** (`draw/upload.ts`): at most half a megabyte to a picture, and the last drawing stays until the next is whole. One draw call for each town.
- **Far and near.** One town at a time is drawn finely: the one asked for through the handle, else the one the director has sent the camera to, else the one within 16 units that is nearest the middle of the picture.
- **Levels** come from the new preset field `towns`. A phone or tablet on Ultra has the towns of High.
- **Whose it is:** the flag in the player's colour, and their own piece cut in pale stone on a plinth at the quay, bots included (`draw/statue.ts`). The flag's pole used to vanish from far off, which left the flag in the air; it stays now.
- **Somebody who leaves** keeps their town until the game ends. The server forgets them, so a page opened or reloaded after that does not show it.
- **The seed** is in `seed.ts` alone. It takes `state.townSeed`, which is just what `claude/towns-server` sends, so nothing has to change when the two are joined. Until then it comes from the dreams and places dealt onto the board, never from the room's code. The six kinds of town are dealt from it by street.
- **Without towns the game goes on:** no graphics card, a lost card (they come back with it), code that cannot be fetched, or a worker that fails three times in a row. There are none in the reel, whose pictures were composed without them.

## One thing that differs from the notes

towns.md, section 6, gives each player the nearest place. The first of `TOWN_PLACES` is that, but it is out of the near view on every laptop, and mostly cut off in the wide one (15 to 42% of it shows up to 1920 x 1080). So a player's own town has the **last** place, the other end of the arc, and the rest follow from there in the order of play. It is in the picture during play on every laptop tried, and a test holds it there. To change it, change `ORDER` in `residents.ts`.

## The handle

`boardTowns` in `scene/town/handle.ts`; "The handle" in `frontend/README.md` says how to use it for something that arrives and something that goes.

| | |
|---|---|
| `whereIs(playerId)` | Where a town stands |
| `block(playerId, plot)` | Where a block stands: middle, rotation, size. Null until it has been drawn |
| `raise(playerId, plot, share)` | 0 sinks a block out of sight, 1 is where it belongs. Kept through every drawing |
| `hold(playerId)` | Leaves the town as it looks. Returns how to let it catch up |
| `askNear(playerId)` | Has it drawn finely. Returns how to end that |
| `shown(playerId)`, `watch(…)` | What can be seen now, and a call when it changes |

## Looked at

In Chromium, drawn in software, with `node tools/towns/look.mjs`: whole games between bots, played by the Go tests and handed to the real page.

| What | How it looked |
|---|---|
| 2 and 6 players, first round and last, near and wide view, High, 1280 x 800 | Good. Green hamlets grow into lit towns, doubled in the water, each of another kind |
| 6 players, last round, Low and Medium, 1000 x 625 | Good. Shapes and lit windows still read |
| Close to: High with 2 players in the first round and 6 in the last, Low with 2 in the last | Good. The flag and the stone piece read |
| 2 players, last round, Ultra, from the seat and close to one town, 1040 x 600 | Good, and the richest of them. Drawn in software each picture takes seconds, so the second town came late |
| A built page from the real server, under its security policy, 2 players, Low | The same, with nothing on the console |
| The same with the worker blocked | Three tries, one warning, no towns, and a game that can be played |
| A phone held upright, 390 x 844 | **No town is in the picture**, as towns.md expects. Phones need the visits |

Mended on the way: a browser refuses an index that was first bound as something else, so no town showed at first; the first copy of a picture waited 10 ms for the graphics card; the signs took 10 ms to write; the fine drawing went to the nearest town, not the one looked at.

## Costs

Metropolises as full as they can be, with a stone piece on the quay. In brackets, what section 9 allows. `draw/redraw.test.ts` holds them to it.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Triangles, the largest from the seat | 5,668 (6,000) | 10,906 (11,000) | 14,896 (16,000) | 16,021 (20,000) |
| All six | 29,523 (36,000) | 57,360 (66,000) | 83,871 (96,000) | 92,269 (120,000) |
| Close to | 15,048 (18,000) | 27,753 (35,000) | 48,445 (60,000) | 79,426 (85,000) |
| Memory, six far and one near | 6.6 MB (12) | 11.0 MB (22) | 23.4 MB (40) | 35.7 MB (55) |

- To make room for the stone piece on Medium, the smallest thing drawn from the seat went from 1.25 m to 1.29 m. No limit was raised.
- **Time on the page:** the longest stretch in the last runs was 2.6 to 6.0 ms, against 8, measured from a profile while drawing in software. One earlier run with two browsers at once showed 8.8 ms in the writing of the signs. That is now done in half as large steps, and the runs after it showed 4.1 and 5.1 ms.
- **Memory after a game:** after each of three games the counts of textures, buffers and programs on the card grew by just as much with the towns as without. The board itself leaves four textures, a buffer and a program behind each time, on Low. That is older than this work and still to be cured.
- **Download:** 82.7 KB of the towns' 90, worker included, and the ground plans besides. `tools/budget.mjs` already had the line; it found nothing to weigh until now. **Only 7.3 KB is left for arrivals, visits and the beacon.** The board is at 457.0 KB of 461.7, of which the towns' door is a small part.

## State of the checks

- `npm run typecheck`, `npm test` (2,280 passed, 3 skipped as before), `npm run build` and `npm run budget` pass.
- New tests: a whole bot game describes the same towns with every secret, with none and with false ones in their place (`secrets.test.ts`); what is drawn again; limits; the hand-over; the worker's failures; who has which place; and that nothing is left when a game is left.
- **Check does not pass**, for two reasons that `life/world-towns` has as well. Both were run there to be sure:
  - `simulations`: `TestANormalRace` with 3 players.
  - `game`: `npm run smoke` gives up waiting for "The last lap". With that wait and the look at one explanation left out of a copy that was not kept, the whole game ran to the rematch on this branch.
- That browser test draws without a graphics card, so it never sees a town. Nothing in Check does; `look.mjs` has to be run by hand.

## Left

- **Speed on a real graphics card was not measured**, nor the towns in Firefox or Safari.
- The near form pops into place of the far one. Both have the same shapes, so it is slight.
- When a town is close to, the water mirrors its near form too; section 9 asks for the far one.
- Before a town is there the sea is empty: the soft outline of section 9 was not made. A town rises out of the water when it comes, as a dream does.
- Boats and flags move on Low as well, where section 9 asks for none. With reduced motion everything is still.
- With no graphics card there is no drawn outline in place of the towns.
