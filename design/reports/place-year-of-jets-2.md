# place-year-of-jets-2: the second round on the private airfield

Branch `claude/place-year-of-jets-2`, from `origin/claude/place-year-of-jets`. Everything is in `frontend/src/world/places/built/year-of-jets/`, and nothing outside it was touched but this report. Seen on the stand-in land only, drawn in software: **there was no graphics card, so no pace was measured.**

## To decide: the sun is that of the evening
The notes ask for first light, with a low sun behind the tail, the arch behind the jet and the terminal at the right. Those cannot all be true here. At first light the sun stands in the north-east, and from where the arch and the terminal are both seen it is behind the camera. In the evening it stands in the north-west, just behind the tail. So the place has a true evening in June (day 160, 9 degrees up), which gives the picture that was asked for. If it has to be a morning, the arch goes out of the arrival, or the sun is put where it never stands (`change.from` in `shown.ts` would do it).

## The notes, one by one
1. **Arrival.** The camera stands 1.8 m up and about 33 m from the jet, which was 56. She fills more than half the width, her nose half towards us. The carpet runs from her steps into the foreground, the arch is behind, the terminal at the right. Lunch stands large at the right, 10 m from the lens, and the frame cuts its further chair. For this the jet was moved 14 m out and turned by 9 degrees.
2. **Light.** As above: gold behind the tail, bright edges, long shadows towards us, lit ovals, blue lamps, mist over the grass by the runway. Gold lies in long streaks on the wet ground. Of the plum little is seen there from the arrival, where the deck stands before the tail's reflection.
3. **Reflection.** Worked out from the true line of her belly and crown, with each window, the door, the engines, the tail and the tyres, and it begins at the tyres. The jet on the next stand has one too. The steps, the truck, the deck and the people have none.
4. **Paint.** A finish of its own (`hull.ts`) mirrors wet ground, a dark line of woods and a sky that burns round the sun. Panel lines, rivets from near, an emergency exit, grime, soot behind the engines, lights at the wings' tips.
5. **Hangar.** Warm light that falls from above and leaves the roof dark, darker steel, rain runs and splashes on the cladding. The covered jet is lit as a round thing and lies in cloth.
6. **`hall` and `tower`.** `hall`: the jet under the dark edge of the roof, a bench with a lit lamp, a vice, spanners and a fan, and a painted way out to her. `tower`: from the grass beyond the runway, with a jet that has just lifted off, lamps, the tower before the far arches, and hares.
7. **Concrete.** Slabs of several tones, some joints of tar, patches light and dark, tyre marks, and puddles of three sizes.

## Ten poorer things, found and mended
1. Flipped surfaces that end in a point lost their last ring of faces, so the windows on her right side were never there. A fault in `draw.ts` from the first round.
2. Shadows fell on the ground that cast them, in a fine grid, and in stripes on the tail.
3. The planter's flowers looked like ghosts: the kit's leaves melt away near a camera. There is lavender of our own now.
4. Half of all blades of grass were black, as their backs were lit from below.
5. Mist ended in upright edges and was blue.
6. Woods far off were mustard yellow.
7. The newer hangar across the field burnt out white.
8. Puddles had rings round them like a map.
9. The hangar's floor was one flat colour, half the picture on a phone.
10. Upright views had nothing but ground below; `steps`, `lunch`, `hall` and `tower` have something there now.

## Figures, on the stand-in
| | Triangles | Limit | Shapes |
| --- | --- | --- | --- |
| Low | 89,391 | 90,000 | 8.1 MB |
| Phone | 115,743 | 165,000 | 9.0 MB |
| Medium | 381,670 | 420,000 | 19.8 MB |
| High, Ultra | 381,670 | 450,000 in the notes | 19.8 MB of 20 |

`npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass on the last commit. Check was not started, as the task says.

**The page's share is full**: 8.0 KB of 8. My first version was 2 KB over and was cut down. Whoever adds to `shown.ts`, `glow.ts`, `hull.ts` or `wet.ts` has to take something out.

## What was looked at
After the last change: all eight views at Low, Medium, High, Ultra and on a phone upright (390x844) and on its side (844x390), and `--round` far and near at Medium. By day all views at Medium, just before the hangar's floor was changed. The sheets were looked at whole, and single pictures at full size along the way. The game itself was not run, so touch, keyboard and reduced motion were not tried.

## What is to change in the shared files
- `frontend/world/sites.json`, `year-of-jets`: `"look": 276` in place of `200`, and `"width": 80` in place of `90`. This replaces the 271 of the first report.
- Nothing else.

## To be looked at on the true land, and on a card
- **Time it at High, at Low and on a phone.** The wet ground now follows two aircraft in place of one, and there are three strong lamps where there were none. If it is too slow, take the second `aircraft(...)` out of `mirrored` in `wet.ts` first.
- Whether trees of the map stand in the gap between the hangar and the terminal. They would shut out the sun, and with it the whole light of the arrival. Some may have to go into `clears`.
- Low has only 600 triangles to spare under the task's limit.
- The rest of the first report's list still holds.

## What I am not content with
- The upright arrival: its lower third is only wet ground with a streak of sun.
- The sky round the sun is pale, without a disc.
- The grass by the hares is tufts on a plain ground.
- At Low the carpet is paler, and trees seen from above stand singly.
- From straight behind, the camera is carried over the hangar, and its roof fills a corner of the picture.
