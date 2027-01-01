# place-queensdown-house

The house of the board at its full size, on downs that are made up: `frontend/src/world/places/built/queensdown-house/`. Nothing outside that folder was touched but this report. No real house was looked up, and the land is invented too.

## What is there
- **The house:** cream render on a brick foot, two round bays of six windows on each floor, steel windows with level bars, a swept roof of small clay tiles with one dormer, three tall stacks, a balcony, a glazed sun room with a deck, and an arched brick door on the drive side. Every pane has a room painted behind it.
- **The room in the right bay** is built, with a seat, curtains, a mug and field glasses: the card's picture is seen from there.
- **The gallop:** sand with hoof marks between white rails, 460 m from a fold on the left to the far side of the brow.
- **The string:** five horses with riders in coloured silks, the grey third. From Medium up they run at 9.8 m/s with every leg moving, and 14 others come up after them by ones and twos. Their shadows run with them over sand and grass, and sand flies. On Low and on a phone they stand still in their stride, four and five of them.
- **Garden:** terrace, lavender, roses, a striped lawn, clipped yew, breakfast under a parasol, somebody with a mug and a black labrador, the trainer with an old open car.
- **Downs:** a clump of 16 beeches, a copper beech, thorns in flower, sheep, a small farm, fields without hedges, chalk tracks, belts of trees, and mist in the hollows.
- **Light:** seven on a May morning. The sun is given as a direction, so no latitude is needed.
- **Views:** `door`, `lawn`, `glass`, `rail`, `drive`, `above`, each with one of its own for an upright phone.

## Figures, on the stand-in land
| Level | Triangles | The task's limit | Shapes |
| --- | --- | --- | --- |
| Low | 86,604 | 90,000 | 2.8 MB |
| Phone | 132,610 | 165,000 | 3.2 MB |
| Medium | 376,393 | 420,000 | 5.9 MB |
| High | 500,983 | 600,000 | 6.2 MB |
| Ultra | 500,983 | 600,000 | 6.2 MB |

`npm run budget`: the heaviest place in the build adds 6.5 KB to the page (of 8.0) and 19.8 KB to the worker (of 40). No time on a graphics card was taken, as there is none here.

Passed on the last code: `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest`, `npm run budget`. Check was not started, as the task says. No Go was touched or tested.

## How it was looked at
In the studio, drawn in software. All six views at every level in the morning light, and at Medium by day. After those, one small change closed a slot beside the bays; then only `lawn` and `door` were drawn again at High, `lawn` and `glass` at Low, and the arrival at the rest. Turned all the way round, far and near: Low (by day and in the morning), Medium and High. Phone at 390x844 (all views) and 844x390 (`door`, `lawn`, `rail`, `glass`). The string was also drawn at other moments, to see it move.

- The installed Chromium is not the one that the project's Playwright asks for. The studio was started through a small wrapper outside the repository, which also answers the browser's request for an icon.
- Put beside `top-table` at the beginning and at the end. Gleneagles was not drawn.
- Long names, the keyboard and reduced motion were not tried. They belong to the page round the place.

## The twenty poorest things, all mended but where said
First round:
1. The roof and chimneys were bright orange. 2. The rails were inside out, and grey. 3. The leader of the string was cut off. 4. Hawthorns were dark balls. 5. Yew hid the horses from the bay. 6. The low sun shone right through the house and out at its back. 7. The near rail filled the view along the track. 8. The copper beech stood before the front door. 9. The ground came up through turf, lawn and flags. 10. Walls were missing where the wings stand out at the back.

Second round:
11. Beech stems stayed behind when a tree gave way to the lens. 12. At most moments nobody was on the gallop: others now follow the string. 13. Flowers in the turf were squares. 14. Bricks showed through the floor of the bay. 15. White saddle cloths vanished on the grey. 16. The phone's picture was half bare grass: better, and still the emptiest part. 17. The gallop ended in the middle of a field, seen from above. 18. The drive side was bare. 19. Far trees were a row of balls: closer together now, still plain. 20. A dark slot stood beside each bay.

## To change in the shared files
- `frontend/world/sites.json`, `queensdown-house`: `"width": 60` becomes `"width": 70`. `"look": 300` stays.
- `told.ts`: nothing has to change. `'manor'` is no longer used for it once this folder is there.
- `dreams.json`: nothing. The words fit what is built.

## Different from the brief
- It is always seven in the morning. The brief's dusk, with every window lit, is not there: a place has one hour.
- The horses are 6 m apart and not 9 to 11, or only three would be in the picture. The string is 9.8 m/s and not 11.
- The gallop is 460 m and not 600.
- The gap in the yew is 11 m wide, so that the horses are seen from the bay.
- The door view stands a little further back and higher, at u -14, v 64.5.
- The clump has 16 trees and not nine: seven lower ones round it off.
- Medium has moving horses as well, which costs no more than still ones.
- No buzzard, dew glints, single tiles at the eaves or larks. High and Ultra differ only in their shadows and in the lamps.

## To look at on the true land
- The land is ours within 150 m and becomes the given one by 300 m. The gallop keeps its own height all along, and land within 34 m bends to it: see that no bank shows at either end, 200 m to the left and 260 m to the right.
- The horses leave and come by shrinking over the last 22 m at each end. The brow and the fold have to hide that.
- The fields and tracks are painted over 1,800 m square, and were laid out for the stand-in's hills.
- Belts, farm and sheep stand on whatever ground there is: look for any that fall on a steep slope.
- Low has only 3,400 triangles to spare under the task's limit, and the pack's ground is heavier. Take the sheep (about 4,900) first.

## Not content with
- **Somebody who wants less movement still sees the horses run** from Medium up. `place.ts` says that the clock may be held still for them, and nothing in `journey.ts` does so. That is shared code.
- By day in the studio the sun stands behind the house, so the garden front is in shade.
- Close to the lens the turf is a soft pattern under sparse tufts.
- The ceiling of the bay is a little green, from the light that the ground throws back.
- People have simple faces, good from ten metres.

## Of use to others
- `clay.ts`: skins over rings, limbs, balls and boxes that are lit smoothly.
- `horse.ts`, `joints.ts` and `running.ts`: a horse and rider that gallop along a line in the shader.
- `shade` in `running.ts`: the shadow of something that moves, thrown along the sun. The place's own shadows are drawn once and stand still.
- `light/corners.ts` finds depths with the shapes as they were set down, so what moves has to carry a name from its `LOOSE` list. A mark on the finish would be cleaner.
