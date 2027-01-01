# place-grandvenor-house, the second round

Only `frontend/src/world/places/built/grandvenor-house/` was touched. New in it: `people.ts`, `lamps.ts` and `neighbours.ts`. All is invented, as before.

**To measure on a real card: the 25 ms.** There was none here. Goes at High fell from 179 to 73 at the arrival, but the picture took as long as before in software (about 830 ms, before and after), where filling dots is nearly all of the cost.

## The notes, point by point
1. **The bare trunk:** gone, and the hard bar with it. The pines behind the house now frame the sky on both sides.
2. **Lamps and piers:** small iron lanterns on arms, warm, wholly in the picture on a wide screen. The caps are moulded and thinner, with a small stone ball. The lens stands four metres farther back, and the gate is 1.3 m wider so that the house still fits between its piers.
3. **Gates:** two tall leaves of oak with a swept head, boards and a brace below, turned spindles above, strap hinges, a latch with a ring, and a bolt. Both show their faces.
4. **Bands:** only at the corners of the wings now, flush and hardly brighter than the wall. **The board has them on the main block and beside the middle part as well**; the judge's word was followed, so the two differ there.
5. **The two at the door:** a pair arm in arm, in the middle of a step, in a brown coat and a grey-green jacket. The gardener is made the same way.
6. **The yellow patch:** four pines beyond the house break up the sun. What is left is a small soft glint.
7. **The car:** new, with a round body, door gaps, bright trim, spoked wheels, lamps, and glass that mirrors the sky.
8. **`above`:** seven neighbours with lit windows, a lane that goes round the wood, lamps along it, mist, and a green floor in shade instead of brown. The view is lower and farther off, and shows the lane, the lit gate and the sky.
9. **Time and goes:** see above and the figures. Whatever shares a finish is one thing now.

## Figures, on the stand-in land
| Level | Triangles | The task's limit | Shapes | Goes at the arrival |
| --- | --- | --- | --- | --- |
| Low | 88,915 | 90,000 | 4.7 MB | 68 |
| Phone | 134,613 | 165,000 | 5.1 MB | 64 |
| Medium | 398,890 | 420,000 | 8.4 MB | 72 |
| High | 400,298 | 600,000 | 8.6 MB | 73 |
| Ultra | 400,310 | 600,000 | 8.6 MB | 74 |

The heaviest place of the build, whichever it is, adds 4.7 KB to the page and 23.0 KB to the worker, gzipped. Passed on the last change: `npm test` (3,168, 5 skipped), `typecheck`, `world:guard`, the build and `budget`. Check was not started, as `place.md` says. No Go was touched or tested.

## What was looked at
After the last change, at dusk, which is the hour that players see: all five views at Low, Medium, High, Ultra and on a phone at 390x844 and 844x390, and `--round` at Low, High and on a phone. By day only all views at Medium, before the last changes. `top-table` was drawn beside it at the start. The game's own page, its keyboard and reduced motion were not tried: they belong to shared code.

## Ten more things that were poor, and were mended
1. Trees were drawn before the house that hides them, once all was joined: a quarter more time. What is built now goes first.
2. The far wood stood as black humps for whoever looks down.
3. Dead stubs on the pine stems were long spikes.
4. Stone balls had flat sides.
5. The blocks of box on the terrace were bare cubes.
6. Light came through a slit behind the great gable.
7. The sunk panels under the windows and the sides of the pillars had dark streaks.
8. The lantern of the porch and the reader's lamp burnt white.
9. The phone's arrival showed neither gate nor pier on the left; its reader had a trunk beside it.
10. The flat roofs glared at Low.

## To change in the shared files
Nothing in `sites.json`, `told.ts` or `dreams.json`.

## To look at on the true land
- Low is only 1,100 triangles under the stand-in's limit. If room is needed, take the far pines in `wood.ts` first.
- The shade on the floor of the wood lies 30 cm over the ground and reaches a kilometre: look for patches where the land is rough.
- The far part of the lane is a strip 16 cm over the ground. See that it does not hang or sink on a slope, and that it joins the painted lane at u -88 and 88.
- The neighbours stand on `at(u, v)` and go three metres into the ground.

## Not content with
- The 25 ms is not proven. If it is missed, the pines between 25 and 50 m cost most by far (`grove(25, 50, ...)` in `wood.ts`).
- At Low the wood is thin from above.
- On an upright phone only the edge of each pier is in the arrival, and the lanterns are out of it.
- On a phone on its side a bare trunk stands at the left edge of `pines`.
- The mist in `above` is faint close to the house.
- Faces of the people are plain; they are meant to be seen from behind.

## Of use to others
`skin` in `draw.ts` (one smooth skin over rings), `people.ts`, `coach` in `glow.ts` (a car in one finish), `halo` (a lamp that is still seen through a wood). And for every place: **finishes are drawn in the order in which a place first names them**, so add what is built before the trees.
