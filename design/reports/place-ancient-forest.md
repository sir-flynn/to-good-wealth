# The forest you saved: the Hall of Mosses

Branch `claude/place-ancient-forest`, from `life/places`. Everything is in `frontend/src/world/places/built/ancient-forest/`. Nothing outside that folder is touched, but for this report. It was seen only on the stand-in land.

## What is there

- **The hall** (`maples.ts`, `moss.ts`): eight leaning maples round an oval, two before its entrance, six further off, and two that meet over the path as the arch. Crooked limbs with a sleeve of moss, tufts that break its edge, beards in sheets and strings, small ferns on top, sparse leaves with light through them. The limbs are the same at every level; only how much hangs on them differs.
- **The giant** (`conifers.ts`): the spruce, 78 high, 3.6 thick, with seven roots and bark in scales, and somebody with a hand on it. Round it 122 conifers, and five trunks on stilts in a line.
- **Dead wood** (`deadwood.ts`): the nurse log with fourteen young hemlocks, the plate of roots, smaller logs, sticks, roots across the path, mossy stones, the log bridge.
- **Path, walk and water** (`floor.ts`, `walk.ts`): a floor of our own with moss, sorrel, needles and gravel; the boardwalk, its open gate with a carved tree and no words, the split-rail fence; the clear creek with pebbles, weed and small fish.
- **Undergrowth, creatures, people**: sword ferns, sorrel, bushes, vine maples, young hemlocks; the elk; a wren and a banana slug on the log (not at Low or on a phone); three people on the path and the one at the tree, at every level.
- **Light** (`finishes.ts`, `air.ts`): ten on a May morning. Patches of sun are worked out in the finishes, so Low has them too. Mist between the trunks, shafts of light, drops at High and Ultra. What is beyond our trees is painted on a round wall. Seen from the air the wall and the mist are gone, and one dark carpet of crowns lies over all.
- **Views**: `door`, `hand`, `up`, `nurse`, `arch`, `creek`, `gate`, `elk`. Upright phones have their own `door` and `nurse`.

## Figures, on the stand-in

| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,791 | 90,000 | 3.5 MB |
| Phone | 160,704 | 165,000 | 5.7 MB |
| Medium | 419,185 | 420,000 | 12.5 MB |
| High | 564,737 | 600,000 | 17.2 MB |
| Ultra | 574,417 | 600,000 | 17.6 MB |

The page fetches 7.9 KB of 8.0 for a place and the worker 19.8 KB of 40, as `npm run budget` tells the largest of all places. **The 7.9 KB are this place's finishes: there is no room for another.** No time on a graphics card was measured: there is none here, and a wood of loose leaves, drawn twice at High, is where it may be slow.

`npm test` (3168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

## How it was looked at

In the studio, drawn in software. In its own light all eight views were drawn at all five levels from the last state, and of those I looked at `door`, `creek`, `nurse` and `elk` at Low, Medium and Ultra; the other views, High and the upright phone were looked at shortly before, in states that differ in a few trees. 844x390 was seen once (`door`, `hand`, `nurse`), before the last changes to the limbs. By day: `door`, `hand`, `nurse`, `up` and `elk`, also earlier. `--round` at Medium almost at the end, not at Low. From the air with cameras put in for a moment, at Low and Medium.

The installed Chromium is another version than the project's Playwright asks for, so the studio was started through a small wrapper kept out of the repository. The studio also ends with a complaint about one file not found (404); `top-table` does the same. Long names, the keyboard and reduced motion were not tried: they belong to the page round the place, which is unchanged. Gleneagles needs its maps and could not be drawn, so the comparison was with `top-table`, by looking at its Medium pictures once at the start.

## Where it departs from the brief

All in `measures.ts`, mostly because one thing hid another:

- The arch is 25.6 at 98 (was 26 at 90): the giant stood before it. The door looks to 97.
- The nurse log lies to 128 and not to the south, where it would have crossed the creek. Its view is from the south side of the log.
- The plate of roots is 25 at 148 (was 30 at 160, in the creek). The elk is 33 at 54 (was 38 at 40, out of the picture).
- The boardwalk runs from the gate along the creek to the log bridge. Its lamps are left out: in the morning they were white boxes.
- Evening is not made: a place has one hour, and this one is the morning.
- At Ultra the moss is tufts and no true fur, and there are about 3,000 plants and not 4,000.
- The camera stays within 15 metres of the spot it looks at, and cannot rise above the hall.

## The twenty poorest things

First round, mended:
1. The bark of the giant was stretched, then looked like cobbles. 2. Greens were emerald. 3. Beards hung in square blocks. 4. The plate of roots was a sea urchin. 5. Bushes and saplings stood before four cameras. 6. The one at the tree stood inside a root. 7. Sunlit leaves and ferns burnt out to white. 8. The creek had white froth and a net of pebbles. 9. The elk was in two pieces. 10. Ferns looked like agaves from afar: better, still seen in the middle distance.

Second round, mended but where said:
11. The side of the valley stood over the trees as a hard green shape. 12. The painted wood was blotchy. 13. Each level grew other limbs. 14. From the air the floor was a bright square with a few trees on it. 15. At Low the painted wall was seen from outside. 16. At Low the path was broken. 17. Dead stubs with moss looked like flags on a rail. 18. Limbs and beards hung before the lens when turned by hand. 19. By day the floor was nearly black. 20. The roots of the giant begin as spikes at Low: smaller now, not gone.

## To change in the shared files

- `frontend/world/sites.json`, `ancient-forest`: `"look": 60` becomes `"look": 105`. `width` stays 20. The position stays.
- `told.ts`: `setting('The forest you saved', 'Hoh Rainforest, Washington', { ours: 'cabin', firs: 0.9 })`: the cabin is no longer drawn, as the place is built by hand. `ours: 'cabin'` should go, if the type lets it, since there is no house in this forest.
- `dreams.json`: nothing.

## What others could use

- `Clay.ts`: limbs that are never twisted, with moss or bark told for each point. It began as that of `photo-safari`; one of the two could go into the kit.
- `Cards.ts`: thousands of strips of leaves as one crowd each, which lie as they like. The kit's crowds only turn about the upright.
- `light/corners.ts` leaves out only finishes of certain names, so ours borrow them (`LOOSE` in `measures.ts`), as `photo-safari` does.

## To look at on the true land

- All the map's trees within 125 m are left out and ours stand there by chance, not where the survey has them.
- The land within 125 m is let down by 1.1 m, and our floor lies over it. Look at the rim, and whether steep ground shows through.
- From the air: our carpet against the survey's trees and the maps' colour. On the stand-in, which has few trees, its edge is plainly seen.
- Streets, paths and water of the map within 125 m are left out too.
- Triangles: Low has 30,000 to spare for the pack, and that forest is dense.
- The creek keeps an even fall, whatever the land does: look at its banks.

## What I am not content with

- The boughs of the conifers and the young hemlocks are flat cards: good at thirty metres, plain at five, and very plain at Low.
- The arch is seen from the door only as a far opening. It needs its own view to be enjoyed.
- Seen from above at forty metres, on the way in, the change from carpet to forest is a grainy dissolve.
- The people have simple faces and mitten hands.
- At Low the limbs are angular and the moss is thin.
