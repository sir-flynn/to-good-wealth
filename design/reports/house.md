# house: the house on the board, and above all its rooms

**Take `claude/house-clean`, not `claude/house`.** Both hold the same work. Into the first commit of `claude/house` strayed a cache folder of the build tool, with copies of three.js and React from npm. Nothing in it is private, but the guard of the maps takes the numbers in three.js for outlines, and it reads every commit, so Check can never pass there. As nothing may be forced, the same commits stand on `claude/house-clean` without the folder. `claude/house` can be deleted.

From `origin/claude/joined`, whose later work up to `e4aa725a` is joined in. Page only. The design is in `house-design.md`, the last pictures are in `house/`.

## What is done

- **The rooms**, as the design has them: living room, dining table, hall and open stairs, kitchen, bath, main bedroom, study, landing, and a room for somebody younger. Outside: loungers, parasol, seats round a fire, a table in the shade, pots, pool lamps and steps.
- **The building**: frames with depth, a door half open on each floor and in the kitchen, slatted ceilings with lamps let in, a real well for the stairs, gutters and drips, joints in the stone, cladding that turns its corner, and a low chimney over the fire. Outline, roofs and place are as they were; the chimney is lower than the great wall.
- **The light** is worked out for every point: what reaches it from the lamps of its room, from the fire, and from the sky through the glass, with the furniture in the way. It costs the graphics card next to nothing. Each room has its own warmth and its own hours: the kitchen is lit first, the younger one's room last and dark first. The fire, half the living room and the bedside stay on through the night.
- **Coming close.** While the house is looked at, a hand may now come up to the pool, a few steps from the glass, where it used to stop much further out. How near depends on the side, so that nobody ends up in a wall. Small things are fetched only then: the game on the low table, the post, the biscuits in the safe, a duck.
- **How it is made.** The building comes with the board. Everything else is made in the worker of the dreams and arrives a moment later. The frontend README says how to add to it.
- **Two tools**: `tools/house/shoot.mjs` draws any view at any level, hour and size; `tools/house/weigh.mjs` weighs a build in a real game.

## Looked at

Chromium only, drawn in software.

| Round | What was wrong, and was mended |
| --- | --- |
| 1 | Lamps too weak against the lilac dusk. Plants like shards. Hard edges round the pool lamps. Live lamps flared on the glass. The parasol was blotched. The kitchen and the younger room looked out on a bare wall |
| 2 | Pool lamps still edged. Plants too dark. A tree hid the hall. The drawings were too small. The bath and the study were dim |
| 3, with day, late night, Low and Medium | The pool was washed out. The edge of the stair well caught the sky |
| 4, every side, by day, both phones, Ultra | The wall behind the shaded table was missing from the back. Bath mirrors burnt out. A leaf went through a curtain |

Then in a real game against a bot, with a name of 20 letters and less motion: the house pressed at 1366x768 on Medium, 390x844 on Medium and 844x390 on Low, and zoomed by wheel at 1366x768. All good. On a phone held upright the house is out of the picture until "See the whole bay" is pressed, as before.

Weakest now: the bath from the front, where the fins hide most of it (from the left it is good), and the upper rooms by day, which are rather blue.

## Figures

Made in Node on the machine used here:

| | Low | Medium | High and Ultra |
| --- | --- | --- | --- |
| Triangles, always there | 17,301 | 63,611 | 104,969 |
| Triangles, only close to | none | 6,644 | 8,710 |
| Memory | 1.0 MB | 3.3 and 0.5 MB | 5.0 and 0.5 MB |
| Time in the worker | 0.3 s | 0.5 s | 1.1 s |

In a real game, from the usual seat. The dreams are dealt by chance and differ from game to game, which moves these by some 10% or more:

| | Triangles a picture, before and after | Draw calls | Fetched |
| --- | --- | --- | --- |
| Low | 89,000, 116,000 | 46, 52 | 1,466, 1,451 KB |
| Medium | 297,000, 365,000 | 76, 81 | 2,001, 1,942 KB |
| High | 619,000, 810,000 | 138, 151 | 1,990, 2,004 KB |

High draws the rooms more than once, for the mirror of the lake and the finishing passes. The board's code is 409.9 KB gzipped of 461.7 (408.5 before). The first picture came no later: 1.6, 2.3 and 2.3 s, where it was 1.5, 2.5 and 2.3. The rooms were there 3 s after it at Medium and High, with two games running at once on four cores; until then the house is lit but empty. Handing them to the graphics card took at most 3.6 ms in the last run, and 26 ms once in an earlier one.

**Limits.** The house itself keeps to its 15,000 and 5,000. The rooms have limits of their own in `rooms.test.ts`: 18,000, 65,000 and 105,000 triangles, and 8,000 and 11,000 more close to. They are larger than a dream because they are nine rooms and a terrace, and in view for a whole game. `tools/budget.mjs` is unchanged: the code of the rooms comes with a worker and is not in the board's download.

## Checks

**Check is green but for one job** on `79e8980`, the last commit with code in it (run 53059498834): 17 of 18 pass, among them whole games in Chromium, Firefox and WebKit. What came after is only this report and the pictures.

The red one is `simulations (every other race)`, and it is not from here. With two players whoever reaches the flag wins 80.6% of the time, where at most 80% is allowed. Nothing in `backend` was changed on this branch, and the same job fails with the same 80.6% on `claude/joined` itself (runs 53052423054 and 53058312837). I left both the game and the limit alone: that is for whoever has the races.

Here the types, all 3,213 tests of the page, the build, the budget and the guard pass. No test was skipped or weakened and no limit raised. Go was not touched, so its tests ran on GitHub only.

## Left

- **On a real graphics card**: how smooth High and Ultra are with the rooms, and the longest pause as they arrive. Neither can be measured in software. If it is too much, `LIMITS` in `rooms.test.ts` and `least` in `setting.ts` are where to begin.
- Firefox and WebKit by eye. Check plays whole games in them.
- The rooms cannot be walked through: the camera turns round the middle of the house, so the living room and the stairs come closest, and the kitchen from its own side.
- The polished floor throws back the lamps at High and Ultra, but from the usual heights that mostly falls on the terrace, so it is hardly seen.
