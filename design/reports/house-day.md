# house-day: the house by day

Branch `claude/house-day`, from `origin/life/house`. Page only. Four pictures are in `house-day/`: the day close to before and after, the day pressed once, and the early evening.

**Dusk and night are as they were, to the dot.** 34 views before and after, compared by program at dusk (0.64) and late at night (0.9): no point differs in any of them. Close to, pressed once and into the kitchen at Low, Medium and High were compared with the last code. From the seat and along the glass at those levels, and close to and the bath at Ultra, were compared a few commits earlier; what changed after that is only the light of the day, which is multiplied by 0 then.

## Why it was so dark

The sun stands behind the house all day, so everything that a player sees of it lies in its own shade, and the shade of this game is lilac. Nothing was wrong with the rooms. Moving the sun would have changed the whole board, so the house now gets what a house on water gets on its shaded side: light from the open sky and from the bright stone and water before it.

## What is done

- **Daylight in the rooms**, worked out in the worker beside the lamps: what comes through the glass past the edge of the roof, with the furniture in the way, and what the floors throw up again to the ceilings. Bright at the glass, softer at the back.
- **A patch of sun** where the sun does reach, which is through the two skylights that the roofs already had: on the kitchen floor, and upstairs near the glass, around noon. It is clear in the kitchen and hardly to be told from the bright floor upstairs. **The living room, the dining table and the hall have none**, as the sun never comes round to that side. A patch there would fall against every other shadow on the board.
- **The glass** is clear by day and shows the sky only along its surface. The stairs' rail of glass, which was a lilac sheet, is clear too.
- **The pool**: blue-green water with pale tiles, steps and walls seen through it, bent as water bends them, and a falling sheet of the same colour.
- **Walls, terrace and planters** are rose and sand by day and violet again in the evening, with shade under the roofs and the parasol.
- **The passage**: the day comes up between 0.05 and 0.17 of the day and goes between 0.45 and 0.60, while the lamps come on from 0.50 to 0.59. Cloud takes some of it away, and a storm brings the lamps on as before.

`daylight.ts` says how far the day is up, `sunlit.ts` is the building and the pool, `rooms/bake.ts` the rooms. The frontend README says so as well.

## Looked at

Chromium only, drawn in software.

| | |
| --- | --- |
| Every room and every side | By day at High |
| Close to, dawn, morning, day, afternoon and early evening | At High |
| By day at Low, Medium and Ultra | Close to, pressed once and along the glass; from the seat at Low and Medium |
| 390x844 and 844x390 | From the seat and close to, at Medium and Low |
| A storm by day | Close to, at High: lamps, fire and rings on the pool over the daylight |
| A real game against a bot, with a name of 20 letters | The house pressed at 1366x768, and by touch at 390x844 with less motion and at 844x390 |

Mended on the way: stone that had turned grey, rooms that looked lit by lamps, a pool too green and then too loud beside the board, a parasol that burnt out, paving before the glass that was nearly black on Medium, and an early evening in which the day had gone before the lamps came. The last of these, the paving, was looked at again by day at Medium and High only. The keyboard was not tried by hand, as nothing that it reaches was changed.

## What it weighs

| | Before | After |
| --- | --- | --- |
| The board's download, gzipped | 410.1 KB | 411.9 KB (3 KB more were allowed) |
| Triangles and draw calls | | the same |
| Memory of the rooms, Low, Medium, High and Ultra | 1.02, 3.42, 5.22 MB | 1.10, 3.69, 5.62 MB |
| Making them, in Node on the machine used here | 0.14, 0.51, 1.07 s | 0.20, 0.71, 1.41 s |

So the rooms come about a third of a second later at High, in the worker, where it holds up no picture.

**Added to the shaders**, for whoever measures it on a real card:

- *Rooms*: one more attribute of four bytes and two sums at each corner. At each point of the picture a few sums for the live light, and for what stands outside the tint of the stone and a test for sunlight. No new texture.
- *Building*: a program of its own instead of the one it shared with other models, so one more to prepare. At each point, by day only: how far under a roof it lies (one root), and the tint. None of it runs from dusk on but the test of one number.
- *Pool*, by day only: one bent ray, three steps of a loop and the joints of the tiles. This is the dearest part. It has no texture either, and covers only the pool.
- *Glass*: four sums.

## Checks

Check on `cc40ae75`, the last commit with code in it (run 53092658723): **17 of 18 pass, one of them only at the third try.**

- **Red: `simulations (every other race)`**, and not from here. With two players whoever reaches the flag wins 80.6% of the time, where at most 80% is allowed: the same figure that the report on the house has. Nothing in `backend` was changed.
- **`world` failed twice before it passed**, each time in `npm run towns:table`: no town was seen on the phone. The tool looks 4 seconds after the town is asked for. Here, with every core shared with other work, the phone's town first showed after 4.55 s on average with this branch and 4.57 s with `life/house`, six times each. So the 4 seconds are at their limit on a slow machine with either, and GitHub has slow ones and quick ones. But of the runs looked at, no other branch had failed there. I left the tool alone. Whoever has the towns may want it to wait for the town rather than for 4 seconds.

Here the types, all 3,233 tests of the page, the build, the budget and the guard pass. No test was skipped or weakened and no limit raised. Go was not touched, so its tests ran on GitHub only.

## Left

- **Speed on a real graphics card** has not been measured. If it is too much, begin with `throughWater` in `sunlit.ts`.
- Firefox and WebKit by eye.
- On Low the walls upstairs and the curtains are plainer, as they have few points to hold the light.
