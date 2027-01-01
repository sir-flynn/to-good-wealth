# mediterranean-summer: Portofino harbour, from the water

Branch `claude/place-mediterranean-summer`, all of it in `frontend/src/world/places/built/mediterranean-summer/`. Drawn on the stand-in land only. Nobody has seen it on its true land.

## What is there

- **The houses.** 44 painted fronts without a gap: 22 in the long row, 14 round the square, 8 along the south. Arches and shops below, blinds with scalloped edges, green louvred shutters (closed, half open, propped out at the foot), one window in six only painted, painted corner blocks, floor lines and gables, balconies, washing, roof gardens, faded and damp plaster.
- **The yacht.** From the board's own measures: varnished hull, deck planks, saloon, wheelhouse, bridge under canvas, flags from bow to stern, and a 4.2 m table laid for lunch. Twelve friends at every level: six at the table, two on the bridge, two in the bow, one on the ladder, one coming aboard.
- **The water.** A finish of its own, at every level. It works out what each dot mirrors: the fronts (from a small picture made from the same list of houses), the hills, the yacht or the sky. Small boats lie upside down in it.
- **Round about.** Rowing boats, motor boats, two sloops and a launch, piers, sheds, tables, parasols, people and waiters; the striped church and its bell tower; villas, olive terraces, pines; the castle, the yellow church, rocks, and the mountains over the gulf.
- **Light.** Half past ten on a July morning, as the brief has it.
- **Views:** `door`, `headland`, `square`, `table`, `row`, `church`, each with one of its own for an upright phone.

## Figures, on the stand-in

| | Triangles | Allowed | Shapes |
| --- | --- | --- | --- |
| Low | 88,947 | 90,000 | 3.4 MB |
| Phone | about 123,000 | 165,000 | 3.7 MB |
| Medium, High, Ultra | 405,093 | 420,000 / 600,000 | 8.9 MB |

The page fetches 7.8 KB of 8, and the worker 26.9 KB of 40. Low and the page's part are both nearly full. If the true land is heavier, take people ashore and far trees first.

`npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says. **No times were measured**, as there was no graphics card. The water is the dearest shader: time it on a weak phone first. The door asks for about 190 draws at Medium, the White House for 106.

## What was looked at

In Chromium, drawn in software. All six views at Low, Medium, Ultra and on an upright phone; `door` and `church` at High; `door`, `square` and `table` on a phone on its side; all views at Medium in the studio's daylight; `--round` at Medium and at Low. After the last small changes (bushes, trees at the foot of the southern wood, the end of one reflection) only some were drawn again. The game itself was not run, so the keyboard and reduced motion were not tried.

It was put side by side with `top-table` once, at the end, at Medium and Low. To my eye it stands beside it. The two lists below came from looking at its own pictures.

## The twenty poorest things

First ten:
1. The ridge in the west was bare: a roof of leaves covers it now.
2. Friends had long heads and glasses that floated: remade.
3. Cushions, roofs and cloth were burnt white: darker.
4. The yacht was orange: browner.
5. The olive terraces were pale yellow: darker, with scrub.
6. The sheds were open boxes, as their faces looked inwards.
7. The long row's reflection ended in a hard line: it fades.
8. Bare ground over the wall of the south quay: laurels, oleanders and trees.
9. The stones of the square looked like scales: smaller and uneven.
10. Trees hid the castle: cleared and raised.

Second ten:
1. A pale patch climbed the hill behind the square: gone.
2. A tub stood without its tree before the lens: moved.
3. The leaf pattern was drawn out on steep slopes: made the same from every side.
4. The rose window, clocks and round arches could not be seen, as they faced inwards.
5. The church view was mostly sky: a new spot.
6. Ground came through the church's terrace: levelled.
7. Trees stood before the church: cleared.
8. Red blocks on the roof terraces: smaller, with a roof and a door.
9. At Low a dark gully showed in the far wood: the leaves lie higher over the coarse ground.
10. The south row's reflection ended in a hard line too: it fades.

## Where it leaves the brief

- **The church stands at 19 m, not 12**, or the row hides its front.
- **No evening.** A place has one light, and the brief puts the morning first.
- **No true mirror at Ultra.** The water mirrors by its own sums at every level, so Ultra differs only in shadows and corners. Blinds do not move, and there are no sun spots under hulls.
- The long row faces 147 to 192 degrees, not 145 to 200, so that it meets the square.
- `table` looks from over the stern and not from the bridge, to have the whole table.
- The castle stands at 50 m. The far coast is drawn 7 km off and smaller, as the haze hides 25 km.

## What has to change in the shared files

- `frontend/world/sites.json`, `mediterranean-summer`: `"lat": 44.30278, "lng": 9.21129` (97 m in direction 212), `"look": 312`, `"width": 150`. The maps centred on it (`-2` to `-6`) are somebody else's to judge.
- `told.ts` and `dreams.json`: nothing.

## To be looked at on the true land

- We shape all the ground within 320 m ourselves and let it meet the map's by 430 m. See that no step or stray shore lies between.
- All of the map within 340 m is left out.
- The far wood is laid over the map's land from about 260 to 1,250 m, in the west and north, wherever it is over 13 m high. **It may bury true houses in the valley.** If so, raise that height in `canopy` in `hills.ts`.
- The sea floor is 3 m down, and cameras on the water count from it.
- Low's budget.

## What I am not content with

- Close to, the friends are still dolls, and people ashore are plain.
- The bank under the church is bare, worst at Low.
- At Low the wood near the south quay is a painted slope with sharp edges where it ends.
- Upright, `square` is half empty stone.
- Crowns close to the lens in `headland` are coarse.

## Others could use

`Figure.ts` (people in eleven poses), `upside` in `looks.ts` (anything that floats, mirrored at every level for few triangles), `leafRoof` in `hills.ts` (a wood for few triangles). `Solid.ts` comes from `ocean-watch`, with one method added: it belongs in the kit.
