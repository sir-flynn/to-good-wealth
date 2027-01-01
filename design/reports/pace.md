# pace: smooth on the laptop it is made on

Branch `life/pace`, from `claude/complete`. Measured on that laptop: Intel Iris Plus, 8 GB, Windows 11, on the mains, page 1368x912 at two dots a point, in Edge, in the real game with its server and the true maps. The card was the Iris by its own name (Direct3D 11) and not software.

**Auto now picks Medium here and stays there. It used to fall back to Low.** The board comes to about 40 pictures a second, all five places that were measured to about 30 or more at rest and about 55 as they are turned.

## What was slow

Medium and High drew 2052x1368, 2.8 million dots. At High one thing stood out: **the mirror in the water**. It draws the whole scene a second time, it was sized by the dots of the screen, and so on a dense screen it had far more of them than can be seen under ripples. Left out one at a time at the seat, two rounds, in ms on the card of 78 and 81:

| Left out | | |
| --- | --- | --- |
| The mirror | 46 | 50 |
| Shade where things meet | 55 | 70 |
| The glow | 58 | 80 |
| The smoother of edges | 60 | 78 |
| Four samples a dot | 62 | 53 |
| Drawing the shadows | 65 | 80 |
| More than half of the dots | 41 | 39 |

Times on this laptop differ by a quarter with its warmth, so only what is large in both rounds counts.

## Before and after

ms on the card for a picture, and in brackets from one picture to the next, both the middle one. Board: before and after by turns, twice, the mean of both. Places: each once, not by turns, and the last ones on a warm machine.

| | Medium before | after | High before | after | **Auto before (Low)** | **Auto after (Medium)** |
| --- | --- | --- | --- | --- | --- | --- |
| Seat, dusk | 30 (35) | 21 (26) | 67 (71) | 30 (37) | 5 (18) | **18 (23)** |
| Seat, day | 30 (36) | 21 (26) | 64 (70) | 29 (35) | | |
| House close to, day | 35 (41) | 21 (27) | 72 (78) | 33 (37) | | |
| A town | 23 (28) | 13 (18) | 47 (18, with stops of 150) | 21 (25) | | |
| ancient-forest at rest | 76 (88) | 47-62 (54-67) | 72 (73) | 41 (52) | 20 (18) | **27 (36)** |
| raise-the-roof | 50 (53) | 38-60 (38-67) | 67 (72) | 36 (36) | | **20 (18)** |
| ocean-watch | 50 (54) | 40-51 (51-53) | 58 (70) | 32 (36) | | **23 (35)** |
| invisible-house | 55 (70) | 29-36 (36-49) | 56 (55) | 37 (49) | | **25 (35)** |
| city-farm | 57 (70) | 28-33 (34-36) | 65 (72) | 30 (33) | | **21 (19)** |
| A flight, the slowest of five | 19 (21) | 22 (33) | 31 (37) | 18 (19) | | 14 (18) |

At rest the game draws every other refresh on purpose, so 33 to 36 between pictures is as fast as it goes there. In one later run on a warmer machine the forest took 33 (36) on Auto. It is the heaviest place.

**Auto:** Medium from the first page, first step 4 seconds after sitting down, a second one after that, and then nothing for two minutes of turning the board. Before, Medium was called hopeless at about 40 ms and Auto went to Low for a week.

## What was done

1. **Dots first.** From Medium up, a card that is too slow lets go of a fifth of the dots at a time, at least 2.5 seconds apart, down to one for each point of the page and never below, and never takes them back (`fewerDots.ts`, `LowResolution.tsx`). The board and every place keep their own number for as long as the page is open. What is slow is looked at a second time at full pace, as a card with little to do takes its time. A card that keeps up keeps every dot. The canvas, the cards and all text stay as they were. Each step links no shader. The picture after it may be one late: 53 to 109 ms in three steps at High, and 264 in the first, in which the mirror changes too.
2. **The mirror** has at most 0.85 dots for a point of the page. Once dots have been let go of it also does without its four samples. The soft shade reads only the depth for most of its taps.
3. **Auto waits** until the dots are settled before it judges a level, and on a screen with at least 1.2 dots a point accepts 30 pictures a second. On any other screen its rules are as they were. It begins afresh once, as what it had learnt came from the old rules.
4. **Places on Auto** are as plain as on a phone, but as sharp as Medium, from the moment the board had to let go of dots. At Medium itself three of the five would not have held 30.
5. **The way home.** Somebody who has turned round in front of a wall first turns clear of it, for 0.3 to 1.4 seconds of the time the way home has anyhow. `seven-wonders` on a phone went through 6.3 m of rock. Now all 32 built places go through none, from 24 directions, on a laptop and a phone, on their true maps. `clearway.mjs` checks it, and the baker stops for it.

## What looks different

- **High and Medium here are a little softer**: joints in the decking and grain in stone. In pictures at full size the rest looks the same, the reflections too.
- **Auto shows much more than before**, as it was Low. Beside Medium by hand, its places have fewer ferns and less moss in the forest, fewer people at the church, plainer trees and rocks.
- On a strong card only the mirror changes, and only on a dense screen.

## Reviews

Both reviewers read the finished code. The engineer found eight faults that count, all mended, with tests for most: Auto could go back to the level it had given up; the turn before the way home was drawn as if nobody moved, and the test for it did not turn; making a window larger and smaller cost dots each time; a place forgot its number when it was made again; a card that never answers kept Auto waiting; a card at rest could look slow; and a place that was ready was thrown away when the board let go of its first dot. The security review found nothing that stands in the way. Left: the old entry `tgw-pace` stays in browsers that ran a development build. It was never released. What was mended after the review has not been reviewed again.

## Checks

Types and the budget pass. Of 4915 tests 6 do not on this laptop, in files that this branch does not touch: three need links or file names that Windows refuses, and three took longer than five seconds while everything ran at once. Those three pass by themselves. `npm run levels -- --card d3d11 --browser msedge` passes on the Iris: the picture stood still for 111 ms at most, and for 134 before. Drawn in software, `npm run levels -- --browser msedge` fails on this laptop for pictures that stand still, and does so without this branch too: 12 to 24 seconds at worst with it, 30 without. No CI was started.

## Left

- **High chosen by hand does not hold 30 everywhere**: about 27 at the seat and the house, 19 to 30 in places. Medium by hand falls to 15 to 20 in the forest and at raise-the-roof on a warm machine. Auto is the one to play on here.
- **A strong laptop with a dense screen was not tried.** By design it keeps every dot, but nobody has seen it.
- In the forest there is a small black spot beside the great trunk, at Medium and High. It was there before this branch.
- On a screen with one dot a point nothing can be let go of, so a slow card there is where it was.
- The Gleneagles hotel is not checked by `clearway.mjs`, as it is not built like the others.
