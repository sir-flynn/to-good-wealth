# Aqualot, at anchor off Monaco

Branch `claude/place-aqualot`, all of it in `frontend/src/world/places/built/aqualot/`. Drawn on the stand-in land only. Nobody has seen it on its true land yet.

## What is there

- **The yacht**, from the board's own curves: hull, portholes, the five lit steps with water running down them, the pool, four storeys with round stern ends, the observatory, the dome and the mast. For her full size: glass rails with teak caps, stairs to the upper deck, loungers, sofas, a table for twelve, breakfast, an anchor and chain, and the board's tender at the platform. Her rooms have depth behind the glass at every level.
- **The sea** round her is a finish of its own. It works out the yacht, the hills, the lamps of the town or the sky from the way the light goes on, so she is mirrored at every level. Ultra has the true mirror under it.
- **Monaco**: the Rock with its cliff, the Oceanographic Museum under floodlight, the cathedral, the palace, the breakwater with its light, the yacht club, the casino, the seafront, the twin tower, boats in the harbour, about 690 blocks of town on the slope, and the limestone hills.
- **Views**: `door`, `water`, `bow`, `above`, `steps`, `pool` and `shore`, and the same seven for a phone held upright.

## Figures

On the stand-in land. Limits are those of the task.

| | Triangles | Limit | Shapes |
| --- | --- | --- | --- |
| Low | 69,000 | 90,000 | 2.3 MB |
| Phone | 103,000 | 165,000 | 3.9 MB |
| Medium | 272,000 | 420,000 | 6.0 MB |
| High, Ultra | 272,000 | 600,000 | 6.0 MB |

What the page needs is 6.6 KB of 8, and what is built at most 19.8 KB of 40. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

**The pace was not measured.** There was no graphics card here. The sea fills half the picture and its shader is the dearest thing in the place, so time that first, at Low above all.

## What was looked at

In Chromium, drawn in software, at dusk unless said:

- All seven views at Medium at some point, most of them by day as well, and all seven on an upright phone. The door was looked at again at every level, near the end.
- At Low: door, steps and above. At High: door, steps and bow. At Ultra: door, water and shore.
- On a phone on its side: door, water and pool. `--round`, far and near, at Medium.
- After the last changes to slopes, trees and the edge of her reflection: Low, Medium and the phone on its side. High, Ultra, the upright phone and `--round` were not drawn again.

The real game was not run, so the keyboard and reduced motion were not tried here. They belong to the journey and not to a place.

## The twenty things

The first ten:
1. The slopes were drawn inside out, so the pale land under them showed instead.
2. The Rock was a wall of square patches. It has a finish of its own now, with beds, rust and scrub.
3. Green cones of the land stuck out of the foot of the Rock.
4. The museum was edge-on and had no arches to be seen.
5. The town was brown and grey, with windows darker than walls.
6. The water was too smooth, and its reflections lay in hard contour lines.
7. The platform ended in a ledge halfway along her side.
8. There was a white gap in the glass where two parts of a band met.
9. Her decks were bare.
10. Teak went red at dusk.

The second ten:
1. The hills were black at dusk. The air between lifts them now.
2. The town's blocks were all alike. Storeys, bays, awnings and the share of lit rooms vary now.
3. The seafront was one huge slab. It is three volumes.
4. Her side was flat. The lamps under water shine up it.
5. Joints of the doors in her side read as drawn lines.
6. A rail ran across the steps, and a brown strip across the pool.
7. The pattern in the pool was like marble, and too bright.
8. She was too small on an upright phone, and from above.
9. The land came through the slopes in dark patches, worst at Low.
10. The cape in the east ended in a cliff.

Top-table was drawn from the same studio at the start, and looked at as the mark to reach. The two were not laid side by side again at the end.

## What has to change in the shared files

`frontend/world/sites.json`, for `aqualot`: `"look": 300` to `"look": 284`, and `"width": 100` to `"width": 160`. Its position stays. Nothing in `told.ts` or `dreams.json`.

## To be looked at on the true land

- The shore is found by looking outwards from the yacht for the first land above 0.8 m. Quay, town, lamps and moored boats all follow from it. See that the quay does not run across the harbour mouth.
- All of the map's houses, streets and hedges within 2,600 m are left out, as the town is built here. Trees are left out only round the Rock.
- The land of the Rock is let down under the built one. See that none of it shows outside, above all on the harbour side and in the west, where the Rock meets the land.
- The slopes are laid over the land, 18 m clear of it far off and 38 m at Low. See that no hill comes through, and that no house up there is buried.
- Yacht club, casino, seafront and twin tower stand where the brief has them. Nobody has checked them against the map.
- The sea floor is laid 4 m down within 700 m, and the heights of cameras are counted from it.

## Where it leaves the brief

- **The museum is turned** about 33 degrees further east than its cliff runs, so that its front is seen from the door. Where it truly faces, it is edge-on.
- About 690 blocks, not 900.
- Left out: swimmers and their buoy, the cruise ship, gulls, the yacht's rolling, the tender's wake, and the second flight of stairs to the third level. The roofs leave no room for that one without a hole in them.
- The underwater glow and the waves are there at Low as well. They are in the same shader as the sea.
- The door is 101 m off with a lens of 46 degrees and the upright one 126 m off, both nearer than the brief has them.

## What I am not content with

- By day the town is still greyer than it should be, and its blocks plain from close to.
- The lit rooms lie in the water as patches with hard edges, and the tender has no reflection below Ultra.
- Her foredeck is bare white from above.
- Trees on the upper slopes read as dark dots.

## Of use to others

`skin.ts` (walls and roofs that follow a curve and are lit as curves), `rooms` in `finishes.ts` (rooms with depth behind glass), and `blocks` in `ashore.ts` (a town from single boxes, 10 to 30 triangles a house). The place also puts finishes of its own in the place of the kit's `glassroof`, `pool` and `lagoon`, so that glass throws no shade and the mirror and the corners leave them alone.
