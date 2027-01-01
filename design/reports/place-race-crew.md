# place: race-crew

Two twelve metre yachts side by side off Fremantle, in `frontend/src/world/places/built/race-crew/`. Nothing outside the folder was touched, and it has been drawn on the stand-in land only.

## What is there
- **The boats**, in the board's shapes and measures, 19.5 m long and heeled 21 degrees: one of varnished planks, one white, red under a white line, teak rail and laid deck, two wells, wheel, pedestal, winches, tracks, hatch, bent mast, spreaders, wires, boom and pole. Retroussé stern, no cabin, no guard rails.
- **The sails**: cream, with seams, three rust stripes, battens, folds at the corners and the plain 12 over its bar, readable from either side. They let the low sun through.
- **Twelve people in each boat**: one at the wheel and one beside, a trimmer, two at the pedestal, one at the mast, one at the bow, five along the high rail with their legs over the side. Six a boat at Low and on a phone.
- **The sea**: true waves of about a metre from the south-west, crests that break, foam in nets and streaks, a hollow along each hull, bow wave, spray, wakes, and the sails' light in the water. Boats, mark and launch ride the same waves.
- **The shore**, by the brief's bearings: seven cranes and stacks of boxes, a ship alongside, the two moles with a red and a green tower, the museum, the Round House on its bluff, the old town, Norfolk pines, suburbs. Further off Perth, Rottnest with its light, ships at anchor and other racing pairs. An umpires' launch astern from Medium up.

Views: `door`, `rail`, `wheel` (over the helmsman's shoulder), `quarter`, `lee`, `above`, `port` and `town` (both through a long lens). An upright phone has its own `door`, `rail` and `lee`.

## Figures on the stand-in

| Level | Triangles | Shapes | Allowed here |
| --- | --- | --- | --- |
| Low | about 60,700 | 2.4 MB | 90,000 |
| Phone | 66,402 | 2.5 MB | 165,000 |
| Medium | 227,866 | 8.4 MB | 420,000 |
| High, Ultra | 227,866 | 8.4 MB | 600,000 |

The page needs 7.6 KB of 8, **which is close**: the shaders of sea and sails are most of it. The worker needs 12.6 KB of 40.

## What was run
`npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

Looked at in Chromium without a graphics card, at 1366x768 unless said:
- Medium: all eight views by dusk; by day all but `wheel`; `--round` by dusk, far and near.
- Low: all eight by dusk; `door`, `quarter` and `above` by day.
- High: `door` and `lee`. Ultra: `door` and `wheel`. By dusk only.
- Phone upright: `door`, `rail`, `lee`, `quarter`, `wheel` and `town` by dusk, four of them by day. On its side (844x390): `door`, `rail` and `wheel`.
- Medium and Low at a second moment, as the sea is never the same twice.

Not every view was drawn again after the last small changes. The game itself was not run, so the keyboard and reduced motion were not tried. **Nothing was timed**: there was no graphics card.

## The twenty poorest things
First time:
1. From the brief's door (280 degrees) one boat hid the other. The door now stands at 252 degrees, on the weather bow.
2. The land was black: its faces had no direction.
3. Foam lay in flat clouds. It is a net with holes now.
4. Foam broke into pixelled specks from afar. There it fades to a tone.
5. No spray was to be seen: it began inside the hull.
6. Sails were flat and white. Less sun, darker cloth.
7. Shadows of wires were rows of dashes. Wires cast none.
8. Sails had a woven pattern of false shade by day.
9. Salt on the red paint looked like camouflage.
10. The crew's shins stood out from the hull like pegs.

Second time:
1. Light from the water drew a cartoon web on the white hull.
2. Diamonds of two colours at people's hips.
3. The deck was wider than the hull at the stern.
4. The bow wave was too small for the speed.
5. The mark's handles looked like writing. Gone.
6. Cranes and towers had taken on the pattern of the suburbs.
7. The moles were smooth as concrete.
8. Dotted dark lines along every crest, and a step in the colour of the sea at 900 m.
9. On an upright phone one boat hid the other, and the rail view cut off the crew.
10. Dark glasses like a bar across the face, and two lights on the mark.

The arrival was laid beside `top-table` from the same studio at the start and again near the end.

## To change in the shared files
- `frontend/world/sites.json`, the line with `"id": "race-crew", "grade": "plot"`: `"width": 25` becomes `"width": 40`. **`"look": 70` stays**, unlike the brief's 100, because the door now looks to 72 degrees, with the cranes at the right. The spot stays.
- `told.ts` and `dreams.json`: nothing.

## On the true land
- **The map's ground is not shown.** `making.ts` lays all of it under the water and clears houses, trees and streets within 40 km. Coast, moles and port are curves and bearings from the brief. Compare them with the map, above all the moles and the line of the shore from 20 to 75 and from 120 to 170 degrees, which I made up between the brief's points.
- Two things are not in the brief but from memory: a tall office block with a tower by the harbour mouth, and a long pale building on the ridge behind the town. Check them or take them out (`blocks` in `shore.ts`).
- Cameras count from that floor, 2.5 m under the sea (`SEA`). See that the pack has the sea at nought.
- On the way down from the globe, look at the change from the map's coast to this one.

## Where it leaves the brief
- Waves are there at Low too, on a coarser net, and the boats move a little at every level, not at Ultra alone.
- The fin under the hull is not built: the water hides it.
- A hand comes no nearer than 32 m (brief: 14), or it would go through the sails. `rail` and `wheel` are for close to.
- The day light of every place is that of 21 June, so here the sun stands low in the north and shades the headsails. `lightOf` in `light/hours.ts` could take a day in December south of the line.

## Others could use
`people.ts` (somebody posed by where hands and feet are), `swell.ts` with `riding` in `looks.ts` (whatever floats on a sea of waves, its shadow kept right), the way `sea.ts` finds how large a dot is without dotted lines at the crests, `sparks` for far lamps. `Solid.ts` comes from `ocean-watch`, with one attribute added; the two should become one.

## Not content with
- The museum reads as a pale dome and not as a boat turned over.
- Faces are plain at the distance of `rail`.
- From `above` the breaking crests stand in rows that are a little too even.
- Town and port are simple in `town` and `port`, where the long lens brings them near.
- The sea works hard for each dot, with the boats' reflection on top: time it first on a weak phone.
