# finca-cortesin: Finca Cortesín, above the coast at Casares

Branch `claude/place-finca-cortesin`, from `life/places`. All of it is in `frontend/src/world/places/built/finca-cortesin/`. It was drawn on the stand-in land only, in software.

## What is there
- **The main house**: three storeys of limewash under hipped roofs of straw-coloured tiles, seven true arches with a shaded walk behind them, balconies, black awnings, shutters, grilles, a loggia, ten chimneys, and the lookout tower of the board.
- **Two courts**: the great one with its walk on stone columns, twelve orange trees, box hedges, a basin with a jet, and a trolley with one cake for room 12; the narrow one with its channel, palms and bougainvillea.
- **Round it**: the second house, the long wing in seven parts, the pool house with its pergola, the long house.
- **The grounds**: the dark east pool with loungers and day beds, the stairs and their flowering bank, the table under four olives, the rose walk with fourteen arches, the south pool between two rows of fan palms, a green with its flag and five bunkers.
- **Far off**: the bare mountain in the north, oaks on every steep hillside, the sea, the rock and Africa.
- **Light**: half past eight on a morning early in May, the sun 11 degrees high on the east front.
- **Views**: `door`, `court`, `south`, `golf`, `front`, `table`, `above`; all but `above` have one of their own for a phone held upright.

## Figures, on the stand-in
| | Triangles in all | Allowed there | In the arrival | Shapes |
| --- | --- | --- | --- | --- |
| Low | 89,996 | 90,000 | 77,452 | 3.5 MB |
| Phone | 125,170 | 165,000 | 92,212 | 3.8 MB |
| Medium | 416,204 | 420,000 | 339,416 | 7.5 MB |
| High, Ultra | 416,204 | 600,000 | 339,416 | 7.5 MB |

`npm test` (3,168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. The largest of any place, gzipped, is 3.6 KB for the page and 19.8 KB for the worker. Check was not started, as the task says. No times were measured: without a card they mean nothing.

## What was looked at
All views in the morning light at Low, Medium, High, Ultra and on a phone (390x844 and 844x390); by day at Medium and, but for `court` and `above`, at Low; `--round` at Medium, and at Low by both lights. After the last small mends (hills, a few olives) only the arrival was drawn again at every level, and five views at Low. It was put beside `top-table` from the same studio. **Not seen**: Gleneagles, which needs the maps; any photograph, as the network here does not let them through; the true land; a graphics card; the place inside the game itself, so long names, keyboard and reduced motion were not tried.

The browser that Playwright's version names was not installed, so the studio was pointed from outside the repository to the one that was.

## The twenty poorest things, all mended unless it says otherwise
First round:
1. The mountain was three cones: one mass with a summit and shoulders.
2. Roses on the arches were stacked balls: climbers along the iron.
3. Date palms had trunks like barrels: a slim one of our own.
4. The pool was pale grey. Darker now, but see below.
5. The hill behind was bald, then dotted with a few round trees: crowns drawn over the slope.
6. A column stood before the lens in the court.
7. Bunkers had corners, and grey sand.
8. One saw the sky through the ceiling of the walk.
9. Dark dots ran along the walls where pieces of different lengths met.
10. Chimneys on the lower roofs were far too tall.

Second round:
1. At Ultra the pool was choppy, and bright blue from above.
2. A palm stood before the lens when the arrival was turned and brought near.
3. The pool house had a blank end wall.
4. The course ended in straight edges.
5. The phone's arrival was mostly empty grass: nearer the rose walk, with a bed in front.
6. Flowers before the lens were coarse at Low and on a phone: a middle grade for those.
7. The greens in the court were black.
8. The long table stood on a slope, and nobody saw it: level ground and a view.
9. Reflections were hard stripes: softer, with the bank and stairs in them.
10. The mountain's ribs hung like a curtain. Better, not gone.

## Where it departs from the brief
- **The courts.** A court in the middle of a west wing 13 to 18 m deep does not fit the measures given: that wing comes out at 6.5 m, and 30 m are left in the east. The narrow court stands there, so that two courts lie under one roof, as on the board. The second house has a plain court.
- **The tower** stands over the east range, 6 m square, its roof at about 19.7 m with a finial above. Between the courts nobody would see it from the arrival.
- **The middle of the front** has five windows to a floor, set over the arches, and the front ten in all, not eleven. Its ends are 16 and 10 m.
- **The phone's arrival** stands nearer, by the rose walk. From the brief's spot an upright picture holds either the front or the mountain.
- **The evening** is missing: a place has one light of its own.
- Not built: dew, parked cars, light through the curtains.

## To change in the shared files
- `frontend/world/sites.json`, `finca-cortesin`: `"look": 330` becomes `"look": 352`, and `"width": 120` becomes `"width": 90`. The spot does not move.
- `told.ts` and `dreams.json`: nothing. The place brings its own town, land and trees.

## To look at on the true land
- **Low has 4 triangles to spare** under what was asked. If the true land takes it over 120,000, take the groves first (`most` in `garden.ts`), then `slopes` in `far.ts`.
- All heights count from nought at the court. `laid` in `making.ts` shapes the ground out to u -84 to 190 and v -92 to 150, and gives way to the true land over 90 m more. Look for banks that are too steep there.
- Our mountain stands before the true one, its summit 1,180 above the court in direction 8 and some 9.9 km off. Look for a doubled crest.
- `maquis` draws oaks wherever a slope is steeper than about 1 in 20. See that none lies over houses, streets or bare rock.
- `clears` takes everything from u -96 to 100 and v -96 to 140, and the course. Look for true neighbours that are missed, and for the drive, which ends where the map's road was cut.
- The rock and Africa stand on a sea 118 below the court. Set them on the true level.

## What others could use
`hipped`, `arches`, `leanTo`, `chimney` and `balcony` in `parts.ts`; `tejas`, `limewash` and `stillPool` (reflections without a mirror) in `finishes.ts`; the date palm, fan palm, orange tree, bougainvillea, roses and agave in `plants.ts`.

## What I am not content with
- From the arrival, below Ultra, the pool is still greyer than the near-black of the brief.
- The land to the south is bare and sandy when one looks over the roofs. That is partly the stand-in.
- People are the kit's, and their clothes fall by chance: nobody is sure to be in white.
- At Low the climbers on the bank have large leaves, and the south pool has twelve palms, not 28.
- By day the east front lies in shadow. Players never see it by day.
