# place: lake-cabin

Branch `claude/place-lake-cabin`, from `life/places`. Everything is in `frontend/src/world/places/built/lake-cabin/`; nothing outside it was touched but
this report. It has been seen on the stand-in land only, never on the true land, and as the processor draws it, not on a graphics card.

## What is there
- **The light**: a July morning at a quarter past six. The sun is behind the mountain, the sky goes from lavender to peach, the lamps burn, mist lies along the shore.
- **The cabin** of the board at full size: round logs that cross at the corners, lime between them, hand-split shakes with moss to the north, an open truss on four log posts,
  rails, three steps, a stone foundation and chimney, woodpile. All windows look into one lit room with a table, a lamp, shelves and a hearth, and show it truly as one moves.
  On the porch two rocking chairs, a broom, boots, rods, a basin, and the chest with one drawer a hand open.
- **The dock** with its platform, three lanterns, two white chairs, flask and mug, the angler with rod, line and float, a trout in the air, the canoe, and **the plane**, white and plum, on two lines.
- **The lake**, a finish of its own: a mirror along it, and by the shore the coloured stones on its bed seen through clear water.
- **Reflections at every level**, Low and phone too: what stands over the water is built a second time, plainly, and hung under it.
- **The shore**: a beach of round pebbles, boulders, driftwood, the fire with two log seats, 14 log steps, flat stones, long grass, bracken, shrubs.
- **The woods**: Douglas firs and ponderosa pines of our own, larches, birches, an old cherry, and behind the cabin an orchard in rows. They stay low in the line from the lake to the mountain.
- **The mountain** under its woods, with trees on its skyline; low hills and the long island to the west; smoke from the chimney and the fire.
- Views: `door`, `porch`, `dock` (beside the angler), `cabin`, `plane`, `above`. An upright phone has its own of all but `above`.

## Figures, on the stand-in
| | Triangles | Asked | Shapes |
| --- | --- | --- | --- |
| Low | 89,754 | 90,000 | 3.1 MB |
| Phone | 144,200 | 165,000 | 3.3 MB |
| Medium | 415,011 | 420,000 | 6.7 MB |
| High, Ultra | 445,011 | 600,000 | 6.8 MB |

The map's own ground is about 50,000 of Medium and 16,000 of Low. Low and Medium are close to their limits. If the true land is heavier, take from `bands` in `trees.ts` first.
The heaviest place of all, this one among them, needs 7.0 KB of 8 for the page and 19.8 KB of 40 for the worker.

On the code as pushed: `npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says. No times were measured: there is
no graphics card here. Time `lake` and the parts called `mirrored` first.

## What was looked at
- Medium, 1366x768: all six views in the morning and by day. `--round` in both, far and near, was drawn about half way through; after that only the turns that had shown something wrong were drawn again.
- Low: all views in the morning, `door` and `above` by day. High: `door`, `porch`, `dock`, `cabin`, `above` in the morning. Ultra: `door` in both, `cabin` and `plane` in the morning.
- Phone upright: its five views in the morning, `door` and `porch` by day. 844x390: `door`, `porch`, `dock`, `cabin`.
- Not every view was drawn again after the last small changes. Long names, the keyboard and the page round the picture were not tried: nothing in them was changed.

## Where the brief was not followed
- `door` stands 74 out and 16 south of the cabin, turned about the cabin itself. The trees between it and the mountain are kept low, or 25 m firs hide all of the mountain.
- The dock begins 5 north of the cabin's middle, so that plane, cabin and dock stand side by side from the lake.
- No camera stands lower than 2.1 over the lake, as the kit counts a camera's least height from the bed.
- The second moment (7.30, with rays through the trees), stars, and bark and stone in relief at Ultra are not made. Ultra differs from High only by what the kit itself adds.
- The finish of the mist goes by the kit's name `jet`, because that is the one a lens is never turned away by.

## The twenty poorest things
Each round was judged from its own sheets. `top-table` was drawn from `door` at Medium, at the start, and that picture was the one compared with. Gleneagles could not be drawn without its maps.

First round, mended unless it says otherwise:
1. The woods hid the mountain and the sky. 2. Firs showed a bare black core. 3. Mist was one hard band. 4. The slope was a tan lawn with plants like agaves. 5. Mirrored trees were giant leaves.
6. Pink specks over the ground. 7. From above the beach and the dock vanished under the reflections. 8. The chimney was of pastel eggs. 9. From above the far wood was white patches, then corduroy.
10. The plane's reflection was blotched.

Second round:
11. The far wood ended in a cut slab on the horizon. 12. The map's ground came through the beach and the slope in flat patches. 13. Mist seen on edge was beams of light. 14. The angler's head floated over the collar, under a hat
without a brim. 15. Behind the cabin lay bare brown land: now an orchard and a floor of grass. 16. Shrubs were balls on stems. 17. The tops of firs were beads on a string. 18. On a phone the porch view stood inside the wall.
19. The ground close by was smeared. 20. The slope before `cabin` was bare at Low.

## To change in the shared files
- `frontend/world/sites.json`, the line with `"id": "lake-cabin", "grade": "plot"`: move `lat`, `lng` 26 m towards 262, as the brief says, so that the spot is the bench; `"look": 280` becomes `"look": 64`; `"width": 20` may stay. The entry `lake-cabin-6` goes with it.
- `told.ts`: nothing has to change. `ours: 'cabin'` and `firs` are no longer read for this place.
- `dreams.json`: no word has to change. Its pin lies in the middle of the lake; the brief would rather have this spot.

## On the true land
- **`LAKE` in `measures.ts` is -5**: the lake 5 m under the spot. Everything by the water is counted from it. If the map says otherwise, change it first.
- The map's water is left out altogether (`clears`), and our own sheet lies at `LAKE` out to the haze. Any land lower than that would be under water.
- `shore` in `measures.ts` and `shoreAt` in `looks.ts` say the same line, 24 m out. Land is ours for about 45 m either way, and gives way to the map's by 62: look at the seam along the shore there.
- The mountain follows the map's heights. See that it still shows over the low trees from `door`; `highest` in `trees.ts` holds them down.
- The hills in the west and the island are drawn by hand from the brief's bearings. Compare them with the maps.

## Others could use
`Solid.ts` (logs, hulls and limbs that share their corners), `upside` in `looks.ts` with `mirror.ts` (true reflections at every level, without a second picture), `hearth` (one room behind all windows), `ponderosa` and `douglas` in `trees.ts`.

## Not content with
- By day the slope's reflection is a plain olive band.
- At Low the woods are thin from `above`, and mirrored trees are coarse.
- Turned straight on and brought near from `door`, the tip of the plane's fin stands at the foot of the picture.
- Birches and the cherry are the kit's, and rounder than they should be.
