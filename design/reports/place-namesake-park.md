# The park with your name on it, built by hand

Branch `claude/place-namesake-park`, from `life/places`. All of it is in `frontend/src/world/places/built/namesake-park/`. It was drawn on the stand-in land only, in software: never on the
true land and never on a graphics card.

## What is there
- **The gate**: two sandstone piers, open iron leaves, a double arch with scrolls, a lit lantern, and a small brass plate with two strokes for a name. Railings with spears, hedges, kerbs.
- **The bandstand**: eight-sided, cream and wine red iron with brackets and rings, a green copper roof in two curves, a boarded ceiling, eight small lamps, and a girl who dances alone.
- **The swings**: a timber frame on sand, with a boy high on the middle one. He swings; while nothing moves he is held at his highest. His mother waves.
- **The old wall**: seven bays of brick, a gable at the left, broken down step by step to the right, rusted bars, ivy, lamps at its foot; the shed's iron columns and the line of its floor in the lawn.
- **The park**: gravel paths edged with old brick, mown stripes, 15 limes, a copper beech, a horse chestnut with candles, cherries, hawthorns, birches, two beds, ten benches, twelve lamps.
- **Who is there**: about 30 people, drawn joint by joint, with a pram, a dog, a barrow and a lunch in the grass. The small boy stands on the path with his arms wide.
- **Round it**: the street with a crossing, railway arches with workshops, four tracks with masts and a blue train, scrub, the student residence, two goods stores, offices, tenements with bays.
- **Far off**: the cathedral with its spire and green roof, the old infirmary, the Necropolis with its column, three tower blocks, the toll-house steeple, spires and blocks in the west.
- **Views**: `door`, `swings`, `bandstand`, `wall`, `window` (out of the old wall), `above`; upright ones for all six.
- **Light**: golden, 1 May, sun 12 degrees high, from the left.

## Figures, on the stand-in
| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 89,590 | 90,000 | 6.0 MB |
| Phone | 143,842 | 165,000 | 6.2 MB |
| Medium | 385,641 | 420,000 | 15.1 MB |
| High and Ultra | 430,493 | 600,000 | 15.9 MB |

Gzipped, the heaviest place in the build is 3.5 KB for the page and 26.8 KB for the worker. `npm test`, `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. After that run only the
depth of the ivy changed, and the tests of the built places and the types were run again. Check was not started, as the task says. No Go was touched. No times were measured: without a card they mean nothing.

## What was looked at
- All views by dusk and by day at Low and Medium (1366x768), by dusk at Ultra, and on a phone held upright (390x844) and on its side (844x390, by dusk). At High only `door` and `bandstand`.
- `--round` at Medium by dusk and by day. Once on land 6 m higher and sloping, to see that nothing depends on the stand-in.
- Beside `top-table` from the same studio. **Not beside Gleneagles** and not beside photographs: proportions come from the brief.
- The place adds nothing to the page's panels, so long names and the keyboard were not tried. Reduced motion was not tried either: the swing runs on the clock that moves the water.

## The twenty poorest things
First time: 1. The wall was hidden by a pier and by trees. 2. The lawn was wholly in shade. 3. Lumps of ivy hung about the gable. 4. Painted daisies were white blobs. 5. Blades of grass stood singly like
spikes. 6. Limes showed their dark cores. 7. The boy on the swing could not be made out. 8. The viaduct was a blank red wall. 9. Paving broke into blotches. 10. The gravel was lilac.

Second time: 1. Setts filled the lower third of the phone's arrival; there is a crossing now. 2. The tombs stood in a row like battlements. 3. The window's sill flickered. 4. The beech had a red
stem. 5. The bandstand's small lantern was open from below. 6. The boy hovered over his seat. 7. A lamp stood before the lens when turned. 8. The residence was a plain box. 9. Railings at Low had no
spears. 10. Ivy vanished where it crossed a pier.

All were mended. The last one is the only one that was not looked at again at every level.

## Where it departs from the brief
- The eye at `door` stands 13.5 m before the gate and looks 22 instead of 21, with a lens of 39: wall, spire and bandstand are then all seen through the gate. The bandstand is 10 m right of the middle.
- The sun is 12 degrees high and not 8, and the neighbours throw no shadow: the tenements would lie across the whole lawn.
- Swings at 32 m in, but 18.6 left. Trees and hedges are kept low or left out towards the Necropolis.
- Left out: the flat car park house in the north-east, shafts of light through the windows at Ultra, moving leaves. Ultra differs from High only in what the kit adds.
- The crossing, the infirmary and the brick wall that ends the street at the railway are ours or from memory; nobody has checked them.

## To change in the shared files
- `frontend/world/sites.json`, `namesake-park`: `"lat": 55.85893, "lng": -4.23683, "look": 0, "width": 80` becomes `"lat": 55.85781, "lng": -4.23869, "look": 21, "width": 95`. That is 170 m at 223, worked
  out by me: check it on the map. `namesake-park-4`, `-5` and `-6` have the same `lat` and `lng` and move with it, and the pack and its maps have to be baked again.
- `told.ts` and `dreams.json`: nothing. The place brings its own town, land and trees.

## To look at on the true land
- **The neighbours stand where the brief's distances put them**, with outlines and turns of ours. Where the map has the same houses, it may be better to take ours out of `town.ts` and `BUILT` and let the map draw them.
- `clears` takes out everything from u -59.5 to 61.5 and v -85 to 106, the street to u -152, and a strip along the railway. Look for streets that end in the air, above all at the street's two ends.
- The railway is an arc of ours on a bank 2.2 m high. The true tracks should decide.
- The Necropolis has no ground of its own: its tombs stand on the land as it lies, in an oval of 128 by 92 m. The stand-in's hill is 31 high.
- Houses that stand between the park and the cathedral or the hill of tombs. The brief says both are seen; nobody has checked.
- The floodlight on the cathedral is a box from 12 below to 76 above nought.
- Low has 400 triangles left under what was asked. If the true land needs more, take the far city and the ivy first.

## What could serve others
- `parts.ts`: bars, limbs, balls and boards that lie any way they like, `cut` for walls with holes one can see through, and `many`.
- `people.ts`: `person` in eleven poses, children too, in place of the kit's figures near the lens.
- `finishes.ts`: old brick, green copper, setts, flagstones, railway track, worn road paint, lit panes, small glows, and a thing that swings.
- `lime` and `blossom` in `garden.ts`: trees with boughs and no dark core, and trees in flower.
- `tools/studio.mjs` needs the browser that Playwright's version names. Another was installed here, and it was pointed to that from outside the repository.

## What I am not content with
- From the gate the old wall is small: it stands 138 m off, and a tower block behind it is taller.
- Trees of the second rank are lumpy at Low, which shows in `swings`.
- The far city on the stand-in is rows of plain boxes. Only the true land mends that.
- The boy on the swing throws no shadow.
- Faces are plain from nearer than about five metres.
