# childrens-library, second round

Branch `claude/place-childrens-library-2`, from `claude/place-childrens-library`. All of it is in `frontend/src/world/places/built/childrens-library/`; nothing else was touched. Looked at on the stand-in land only, drawn in software: there was no graphics card and no map.

## The notes of the judge, one by one
1. **The reflection**: written anew in `harbourWater.ts`. Colours hang from the foot of the wall in long upright streaks, each under its own thing: books, story room with its lit inside, stairs, bear, wall, boats, and whoever stands on the quay. Every edge grows softer with the distance from the wall, and ripples let more sky in between. A wave is left out before it grows finer than the dots, so nothing is torn or pixelled. The streaks begin nearer the wall than in a true mirror, as the note asks. **Ultra** keeps the kit's true mirror, now nearly calm (`waves: 0.3`), as its usual waves tore the books to pieces.
2. **The light**: a little after seven, early in September, sun 19 degrees high and from the side. Warm on books and bear, long shadows over quay and deck, cool shade under the slice, lamps lit in the story room and over the western stair, a deeper sky. Fifteen heaped clouds stand over the town and the bay (`sky.ts`), flat below and bright towards the sun.
3. **The quay**: worn granite in three greys with joints, strips of small setts, damp patches and puddles that hold the sky. On it chalk drawings, a sandpit, bicycles, two with a box for children, scooters, prams, balloons, tubs of flowers, gulls, two dogs, a kite, and children who run (`outing.ts`). Oak lies on the deep steps.
4. **People**: written anew (`people.ts`). Shoulders, sleeves, cuffs, hands, hems, skirts and coats, six kinds of hair, plain faces, matt cloth. Children have larger heads and shorter legs. Whoever is near a camera has thumbs and a whole face. All who are near each other are one thing to draw.
5. **The books**: gently rounded backs with cords under the cloth, boards that stand out beyond the leaves, leaves as fine lines at the head, leather and cloth that differ, gold flowers and lines, worn ends, corners of another leather. Two stand the other way round and show their leaves and a red ribbon.
6. **The bear**: eyes with a glint, a muzzle, a nose, a smile, hollow ears, pads under its feet, and the red scarf that the bear in the story wears. Planks run along body, arms and legs and grow narrow where they do. The closed tube is now an open slide from a round door in its front, with three children on it.
7. **The castle**: paper, in `castle.ts`. Walls folded like a fan, six-sided towers with slots cut out, white cut edges, printed stones, gates folded open, paper trees, clouds and birds. The sun comes through it a little.
8. **The hill**: rows of houses along the slope from 930 to 1,900 m and five churches with towers, paler with distance, through thicker haze. They stand on `at(u, v)`. The stand-in land has streets on its nearer slopes as well, and `spires` is set, so that churches on the true land get theirs.

## Figures, on the stand-in
| | Triangles in all | Allowed | In the arrival | Goes | Shapes |
| --- | --- | --- | --- | --- | --- |
| Low | 89,330 | 90,000 | 86,200 | 148 | 6.0 MB |
| Phone | 164,162 | 165,000 | 135,862 | 132 | 9.6 MB of 10 |
| Medium | 365,713 | 420,000 | 351,053 | 196 (was 219) | 16.0 MB |
| High | 365,713 | 450,000 | 351,053 | 196 (was 219) | 16.0 MB |
| Ultra | 365,471 | 600,000 | 350,811 | 195 | 16.0 MB |

The page fetches 7.5 KB of 8, the worker 37.1 KB of 40.

**Pace: not shown to be as fast as before.** The note asks for no slower than 30 ms at High, and only a graphics card can say. In software, in turn with the first round, High took about 580 ms where the first took 530 to 550, some 7% more. Each strong lamp cost about 15 to 20 ms of that, so there are two and not six. If it is too slow on a card, take the lamps first (`pools` in `shown.ts`), then the water.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as `place.md` says.

## What was looked at
After the last change: all nine views at Low, Medium, High and Ultra at 1366x768, on a phone at 390x844 and 844x390, and `--round` at High, far and near. By day at Medium, shortly before. In an older Chromium than the repository pins. **Not run: the game itself**, so the journey in, the keyboard and reduced motion were not tried.

## The ten poorest things that were left, and what became of them
1. At Ultra the mirrored books were torn: a calm mirror.
2. The western stair was one dim blue sheet: a lamp over it, oak on its steps, greyer light from the sky.
3. The heaped clouds looked like flames at first: drawn again, rounder and with flat feet.
4. Puddles lay like torn white paper, and black from above: fewer, rounder and paler.
5. The bear looked sad, and then stern: mouth and brows drawn again.
6. Children sat inside the steps, and one stood in the stair with only the head out: set on the edges, and moved.
7. The ice floes were empty, on a glaring blue floor: children who jump, and a greyer blue.
8. Who tells the story was lost before the painted trees: a yellow coat.
9. The door between the books was a beige box: shelves, lamps, and stars over it.
10. The arrival on a phone held upright showed one book: it stands further back and to the left, with three books, the story room and the bear.

## What has to change in the shared files
As in the first report: in `frontend/world/sites.json`, `childrens-library`, `"look": 250` becomes `"look": 232` and `"width": 90` becomes `"width": 95`. Nothing in `told.ts` or `dreams.json`.

## To be looked at on the true land
- **The hill.** Our rows from 930 m outwards and the five churches are invented. Where the pack has its own houses there, they stand among each other: leave out `hill` in `town.ts` if so, and its churches with it.
- **The size.** Low, the phone and the phone's shapes are close to their limits on the stand-in. The true land is heavier: see that both stay within the limits of the tests.
- All that the first report lists: the edge of the quay, the height of the sea, what `clears` leaves out, road and trams.

## What I am not content with
- The western stair is still the plainest view, as the sun is behind the building at that hour.
- The children on the carpet show mostly their backs, and are plainer than those on the quay.
- From `above`, the slopes nearest the library are the stand-in's, and look it.
- The silos and the harbour wall are as they were, and plain beside the rest.
