# What the reviews of the towns on the board left to do: report

Branch `claude/towns-on-board-mend`, from `claude/towns-on-board`, with `claude/town-changes` and the reported end of `claude/town-changes-mend` (ff61051) joined.

## The fifteen points

All were true of the code but the second half of 15, where the reviewer is right and the old report was wrong.

| | What is done | Where |
|---|---|---|
| 1 | A town that fails is set aside by itself and tried again after 1, 4, 10, 30, 60 and then every 120 s. What stands stays, and the others go on. A near form that fails leaves the far one alone. The game goes without towns only if none was ever drawn after four tries of each. It tries again when the browser says the network is back, or the game's own line opens again | `Keeper.ts` |
| 2 | Where a near form stands it is drawn first. Only the changed part of the two pictures is drawn again. If the camera leaves before the far form is there, the near one stays until it is, so no town goes back in time | `Keeper.ts`, `draw/redraw.ts`, `draw/fromAbove.ts` |
| 3 | 30 s for each order, then the worker is closed and rule 1 applies. A page that was asleep gets its time again | `studio.ts` |
| 4 | An upright window begins nothing until the first wide view, a visit, `askNear` or "Your town", which says "It is on its way" and then goes there. **I added one:** the first building the player comes to own, since visits are part of `TownLife`, which waits for a town. That first purchase is offered by "See what has changed", not visited by itself | `onDemand.ts` |
| 5 | `state.streets`, public, in `types.go` and `protocol.ts`. `moments.json` was written again by its tool | `happenings.go`, `residents.ts` |
| 6 | `TownLife` is counted, and `works.ts` and `recipes/grand.ts` are fetched when a town needs them (8 KB each, not counted). The limit is as it was | `fetched.ts`, `tools/budget.mjs` |
| 7 | Nothing is begun or handed over while the board is not shown. An answer from the worker waits | `Keeper.ts` |
| 8 | `look.mjs --lose`. Holds, `askNear` and lowered blocks outlive the card, and a held town comes back as it was last seen | `handle.ts`, `look.mjs` |
| 9 | The numbers go once they are on the card. A test collects the garbage and looks | `draw/upload.ts`, `tools/towns/letGo.test.mjs` |
| 10 | A town is turned into text only when something of it changes | `Keeper.want` |
| 11 | The signs go up in four pieces of 256 KB, one to a picture | `draw/words.ts` |
| 12 | A held town gets its near form, as it looked. A lowered block **did** leave its shade and its lamplight: its lawn glowed yellow and dark. Both now go with it, and come back over 0.6 s | `draw/material.ts`, `draw/surface.ts` |
| 13 | Below | `clearest.ts` |
| 14 | One made-up secret of every kind in `Mine`, a sealed letter and a snag. Each is checked to be present, and for each a town that shows it makes the comparison fail. The README and the Go comment are corrected | `secrets.test.ts` |
| 15 | Settled: see below | `look.mjs --leave` |

**13, whose town is seen best.** The share of the whole island, shore and roofs, that panels, edges, house and dreams leave clear. The player gets the nearest place that is at least four
fifths clear, or else the clearest. It is chosen once for a game, so nothing moves when the window changes. A reload in a window of another size may choose again.

| Clear, in % | 1024 x 768 | 1180 x 820 | 1280 x 720 | 1280 x 800 | 1366 x 768 | 1440 x 900 | 1920 x 1080 |
|---|---|---|---|---|---|---|---|
| Before, always the place on the right | 31 | 59 | 85 | 77 | 91 | 83 | 100 |
| Now | 100 | 100 | 85 | 100 | 91 | 83 | 100 |

**15, what a game leaves behind.** After each of three games on Low the board's own canvas has 24 textures, 153 buffers and 34 programs, the same every time. The four textures, a buffer and a
program belong to the piece picker of the lobby, on a canvas of its own of 640 x 640. It gives that context up when it closes, and they go with it. Nothing is left to cure.

## Figures

**Drawing a purchase again**, a full canal town, middle of 3 to 5 runs in Node on this machine, in ms:

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Far, before | 17 | 26 | 47 | 62 |
| Far, now | 2 | 3 | 4 | 6 |
| Near, before | 69 | 66 | 207 | 232 |
| Near, now | 4 | 8 | 10 | 33 |

That is without a new rank, which still has both pictures drawn whole.

**From the news to the picture**, close to a town on High, 480 x 300, drawn in software at 2 to 3 pictures a second: 7.4 s and 19 pictures before, 4.7 s and 15 pictures now, one run of each.
The seconds are those of a slow machine. The pictures are what counts: 15 are a quarter to half a second at 60 or 30 a second.

**Download:** the towns 86.4 KB of 90 with `TownLife`, where the same count gave 92.6 before (without the additions of `town-changes-mend`). The board 458.6 of 461.7.

**The longest the page was kept busy at a time**, where 8 ms are allowed: 4.6 to 7.0 ms in most runs. **It was over in three:** 9.1 ms making the first material, 10.4 in a run that also lost the graphics card, in making
the shaders again, and 11.1 when the lettering of the signs was measured for the first time, which is older than this work. None of them was cured.

## Looked at

In Chromium drawn in software, with `look.mjs`, `live.mjs` and `shoot.mjs`. The console had no errors, but for two lines after the card was lost that the board brings about without any towns too.

| What | How it looked |
|---|---|
| 1366 x 768, 6 players, High (last round) and Medium (first) | Good |
| 1024 x 768, 2 players, Medium | My town is whole, in the middle of the sky. The other one is half behind the menu |
| 844 x 390, 2 players, Low, and a sale | Good |
| 390 x 844, 2 players, Low: before any, on its way, there, the wide view | Good. The line "on its way" covered "See the whole bay", so it is now in the button, and clear of it |
| 390 x 844, a purchase, then there, round and back with the keyboard alone | Good, focus stays on the button |
| 390 x 844 and 1366 x 768, Low, less motion asked for and a name of 22 letters: a purchase, there and back | Good. Nothing moves, and "See what has changed" offers to go. The bar names only other people, so a long name was seen in the row of players alone |
| 960 x 600, High, a purchase after both branches were joined | Courses, bright edge, roof and lamps as before |
| A block lowered out of sight, with and without the mending | Clean ground now |
| Graphics card lost and given back, with a hold and a near form | All of it came back |

`live.mjs` twice took a picture of an empty canvas. It moves the page's clock by hand, and the background of the page was what showed. Six more runs did not show it, and in 441 pictures by the real clock
the board was drawn in every one.

**Not looked at:** a long name in the bar of the towns, a journey through the globe (needs maps; tests alone), a phone that really loses its network, Ultra in the page, Firefox, Safari, and any real graphics card.

## Checks

`go vet`, the Go tests but for the one below, `npm run typecheck`, `npm test` (2,489 passed, 3 skipped as before), `npm run build` and `npm run budget` pass.

**Check does not pass** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53015540456), on 9e523b0, the last commit before this report). Backend, frontend, infra and vulnerabilities do. The two that fail are those that failed on
the branches this one began from, in the same places:

- *Simulations:* `TestANormalRace` with 3 players. No rule changed here.
- *Game:* `npm run smoke` gives up at `smoke.mjs:249`, waiting for "reached the flag" or "The last lap".

## Left

- The old test that said three failures in a row end the towns was replaced, since point 1 asks for the opposite.
- The near form still goes up in about 15 pictures, as both of its pictures are sent whole.
- A town drawn by `Rising` has no shade of its own on the ground until it stands.
- `design/mock-up/reports/towns-on-board.md` is as its author left it, with the four textures under "Costs".
