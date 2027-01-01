# place-starbonne-2

The second round, on the stand-in land, in `frontend/src/world/places/built/starbonne/`. Nothing outside that folder was touched but this report. No true land was seen, and Check was not started, as `place.md` asks.

## The notes of the judge

1. **Rooms: done.** Below: a dining table with chairs, the sofa with two armchairs, rugs, books, and a kitchen with an island and stools. Behind the fire: a walnut library with pictures and a bar. Above: two bedrooms with curtains, and a study between them. Plants on every floor. Each room has small lamps of its own in place of one even light.
2. **The hill: done.** Dry grass, brush in patches, rocks and winding paths, painted near by and a sheet of its own out to the city. There are 24 neighbours in place of 14, set where the land lifts them into sight, with lit windows and garden lamps. At Low the brush is sparse, and the slopes stay plain.
3. **Gum trees: done.** A tree of our own (`gum.ts`): pale limbs that part, and grey-green heads with sky between them. At Low and on a phone the heads are coarser and darker.
4. **`city`: done.** The camera stands at the edge of the garden with a narrower lens, and the lights fill about half of the picture. Two directions of streets, bright quarters, dark parks, two roads of moving cars, lanes on the slopes.
5. **Bushes before the wall: done.** Rosemary with uneven sprigs in place of the clipped balls, paler where a path lamp stands near.
6. **Falling water: done.** Softer streaks, foam that climbs unevenly at the foot and drifts out over the basin, and a faint gleam in the air.
7. **The hand: not changed**, as asked.

## The ten poorest things that were left

1. The floors of the rooms flickered through the slabs under them in great patches. Mended.
2. The turf and the soil showed through their stone walls. Mended.
3. Bare brown soil on the terraces: now low herbs, with more lavender. Mended.
4. The paths on the terraces ended in the middle of a bed. Mended, but for the left end of the first.
5. Empty gravel at the left end of the house: now a planted bed. Mended.
6. Empty tubs on the terrace: now agaves. Mended.
7. A bare slope beside the garden steps. Planted; at Low and on a phone thinly.
8. The wake of the swimmer was a ladder of hard rings. Softer, and still to be seen from near.
9. The fire seen from the balcony was white at its foot, and on a phone in bands with upright streaks. The phone stands lower and further back now and sees flames. On a wide screen it is still very bright at its foot.
10. The ridges were as smooth as dunes against the sky. Trees stand there now; the farthest ridges are still rather smooth.

## Figures, on the stand-in

| | Triangles | Limit there | Shapes |
| --- | --- | --- | --- |
| Low | 89,637 | 90,000 | 4.6 MB |
| Phone | 151,398 | 165,000 | 6.3 MB |
| Medium | 416,090 | 420,000 | 13.4 MB |
| High and Ultra | 416,090 | 600,000 | 13.4 MB |

The page needs 7.1 KB of 8, the worker 22.3 KB of 40, gzipped. `npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass.

## What was looked at

After the last change, by dusk: all six views at Low, Medium, High and Ultra (1366x768) and on a phone upright (390x844) and on its side (844x390), and `--round` at Low, Medium and on a phone. By day all views at Medium, just before the lens of `city` was changed for the last time.

Everything was drawn by the processor, so nobody has timed it on a card. It was looked at in the studio alone, not in the game: touch, the keyboard and reduced motion were not tried there. It was not put beside `top-table` again in this round.

## To change in the shared files, and to look at on the true land

- All that the first report says under both heads still holds, `"look": 330` in `sites.json` above all.
- **Low has 363 triangles to spare on the stand-in, and Medium 3,910.** If the true land is heavier, take it from `count` in `wild.ts` first.
- The new sheet of the hills lies 0.6 m and more over the land from 96 m out. See that it does not float where the land is sharper, or cover streets and houses of the pack.
- The neighbours look for their own spots with `at(u, v)`. See that none stands in a street or hangs on a slope.

## What I am not content with

- By day the far city is pale and flat, and its blocks look like fields.
- At Low the hill is plain and the lights of the city are few.
- On a phone turned far to the left, one coarse bush fills the foreground.
- The beds upstairs are seen from the pool only by their heads and posts.

## Of use to others

`gum.ts` (an open gum tree), `furnish.ts` (furniture of a few boxes each) and the shared corners in `bake.ts`, which took the shapes from 21 MB to 13.
