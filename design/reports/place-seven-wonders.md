# place-seven-wonders: the Treasury at Petra

Branch `claude/place-seven-wonders`, from `life/places`. Everything is in `frontend/src/world/places/built/seven-wonders/`; nothing else was touched.

## What is there
- **The front**, 25 by 39 m, carved into a niche in the cliff and not set before it: six smooth columns with softened Corinthian capitals, the porch with its steps and three black doors, a frieze of griffins, the lower gable over the middle four columns, two pavilions under the halves of a broken gable, the round temple with its tent roof, capital and urn with the marks of bullets, worn riders, winged figures, the standing woman, four eagles, the two ladders of footholds, the raw overhang.
- **The rock**: one cliff all the way round the plaza, its bands running on into the front that is cut from it. It has no back.
- **The Siq lies where the journey comes in.** The flight (`journey/path.ts`) is all but level for its last 300 m and would have gone through the ground. The gorge is cut along that line, with the bend and the dip that the line has, so whoever arrives flies down it and sees the Treasury appear in the crack. This is worked out from the sums in `path.ts` and looked at from seven spots on the line at Medium and Low, not in the game itself: that needs the maps.
- **The plaza**: trodden sand, slabs of the old road, the railed grating, two camels lying and one standing, two guides, visitors, an awning of goat hair, benches, last night's paper bags, oleanders, a juniper on its ledge, fallen rock, plain tombs in the Outer Siq. By a boulder, the one regrettable bicycle with its flat tyre, and a case with seven stamps.
- **The light** is 9.30 on an April morning, as the brief prefers and the dream says ("pink in the morning"). It uses `golden` with `morning`, `up: 45` and a `change`. Lamps are off, so there are no candles burning, washes or pools.

## Figures, on the stand-in
| Level | Triangles | Limit in the task | Shapes |
| --- | --- | --- | --- |
| Low | 80,273 | 90,000 | 2.7 MB |
| Phone | 107,648 | 165,000 | 3.5 MB |
| Medium | 250,632 | 420,000 | 7.4 MB |
| High | 298,482 | 600,000 | 9.0 MB |
| Ultra | 298,484 | 600,000 | 9.0 MB |

For the page 2.7 KB of 8, for the worker 19.8 KB of 40. `npm test`, `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as the task says. There was no graphics card here, so **no frame times**: the rock's shader fills most of the picture and wants timing on a phone (`--pace`).

Looked at: 1366x768 at Low, Medium, High and Ultra, 390x844 and 844x390 at Phone, all views by Medium and Phone, and `--round` at Medium. Not every view at every level. The browser here is an older Chromium than the one the repository pins.

## The twenty poorest things, and what became of them
First round:
1. Sand white in the sun and grey in the shade: warmer sand, and a neutral light from above in place of a blue one.
2. The paper bags stood like gravestones: a third of them, smaller, in two rows along the way.
3. Boulders like potatoes: flat faces struck off them.
4. Cliffs soft as clay: beds, cracks, hollows and a finer grain.
5. Shrubs like green balls, then like mushrooms: dusty, flat and sunk into the cracks.
6. Bits of the side tombs floated out of the rock: the cliff is cut back to hold them.
7. The right wall of the gorge was missing from the arrival: its corner comes further in, at every level.
8. The front was no paler than its cliff, and then all of it was red as Mars: front paler, cliff browner.
9. Pick marks like wallpaper on the sides of the niche: irregular, and only close to.
10. Worn figures with saw-tooth edges, and pale panels behind them at Low: their ground lies under the wall now.

Second round:
1. A faint grid in the shaded rock: a rounding error in the noise, mended.
2. The gorge wall twice as thick at Ultra as at Medium: corners are rounded off alike at all levels.
3. The near walls of the gorge smeared: grain that also shows on walls seen edge on. Better, not good: see below.
4. Lying camels crouched: lowered onto folded legs.
5. Everything low down was tinted grey by the water marks: only the front has them.
6. The grating looked like a black pool: paler bars, and more of them.
7. The view from above cut off the urn: higher and wider.
8. The foreground bare: pebbles, tread marks and slabs.
9. No dust in the sunbeam: beams at High and Ultra. They are faint.
10. The awning hung before the lens on a phone, and turned by hand the camera stood in the rock: views of its own for the phone, and the hand stops at 45 degrees.

## What is to change in the shared files
- `backend/internal/game/content/dreams.json`, `seven-wonders`: `"lat": 30.3285, "lng": 35.4444` becomes `"lat": 30.3221, "lng": 35.4515`, so that the pin is at the Treasury.
- `frontend/world/sites.json`, `seven-wonders`: `"width": 28` becomes `"width": 25`. `"look": 250` is right, and so is the spot.
- `told.ts`: nothing has to change. Its `style: 'carved'` is not used any more once the place is built.

## Others could use
- `sheets.ts`: nets of points that share their corners (turned things, limbs, lumps, boulders), at about a quarter of the memory of the kit's single faces.
- `relief` in `carving.ts`: worn figures from a few lumps.
- The kit's shadows begin about half a metre behind what throws them (`shadow.bias` in `light.ts`), so thin mouldings throw none. Here the shade under cornices is in the colours instead.

## To be looked at on the true land
- That the land meets the rock between 95 and 165 m (`OURS, THEIRS` in `mass.ts`), also from the air.
- The whole journey in and home again. The gorge runs 410 m out; its walls are as high as the true land is there. Where that is lower than the floor of the gorge there are none, and the last stretch is open. Going home after a turn by hand leads through the rock.
- That the sun still reaches the front: the cliffs are lowest to the south-east for it (`topAt`).
- That nothing of the map is left within 175 m, or along the gorge.
- Low draws one line of the ground in three beyond 220 m: whether the cut for the gorge survives that.

## What I am not content with
- On the way in, some 220 to 300 m out, the lens cuts off a sliver of the left wall at the edge of the picture, for a moment.
- The walls of the gorge nearest to the lens are still plain for something so large in the picture.
- The visitors are the kit's figures, and look it in the views `siq` and `outer`.
- At Low the griffins are a pattern and the figures are lumps.
- The hand turns 45 degrees either way, and comes no nearer than 15 m, where the brief has about 90 and 6: beyond that is rock.
- Seen in the studio's `day`, an afternoon that no player gets, light leaks along the left edge of the niche.
