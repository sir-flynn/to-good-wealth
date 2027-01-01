# finca-cortesin, second round

Branch `claude/place-finca-cortesin-2`, from `claude/place-finca-cortesin`. All of it is in `frontend/src/world/places/built/finca-cortesin/`. Drawn on the stand-in land only, in software.

## The notes of the judge, one by one
1. **Light**: mended. It is still morning, but at midsummer with the sun 10 degrees high in the north-east, so that it strikes the front from the side. Palms, awnings and balconies throw long shadows, the sky is deeper above and gold at its foot, and lanterns burn under the arches.
2. **Walls**: mended. Limewash with slight hollows, paler repairs, ochre at the foot, and grey under eaves, sills and balconies. Reveals of 34 to 38 cm, louvred shutters each left at its own angle, rounded edges to the seven arches. Curtains are those of the kit's windows.
3. **Lawn**: mended. The camera stands nearer, so that pool, day beds and palms fill the middle. Mowing lines, clipped hedges that lead to an avenue of date palms, an old olive in a ring of gravel, and beds on both sides.
4. **Pool**: better, not all the way. The water is dark and shows house, arches, palms and sky, with a fine ripple and a wet edge. Near by and from above it is all but black. From the arrival it is still blue-grey, as one looks so flat over it.
5. **Mountain**: mended. Grey limestone with spurs, gullies, a cliff under the crest, scree and scrub, a lower range before it and blue ones behind.
6. **Hill**: mended. Cork oaks in groves, scrub and grass between, bare earth, a track and a white farm.
7. **Palms**: mended. Three sorts of each kind, leaning and of different heights, with dead leaves under the head and fronds that hang.
8. **Orange trees**: mended. Loose crowns of dark leaves, fruit among them and on the ground. The cake is as it was.
9. **Roofs**: mended. Five clays, older and newer stretches, moss on the north, ridge tiles in mortar.
10. **Life**: mended. Eighteen people: at breakfast, serving, on the stairs, in the pool and beside it, a gardener, two on the green. Seven breakfast tables under the arches and before them. People are there from Medium up; Low and the phone have only the tables.

## Ten more that were poor, all mended
1. One saw green ground between window and wall, once the reveals were deeper.
2. Grass came up through the floor of the terrace.
3. At Low the orange trees turned to gold, as the sun shone through the house.
4. At Low the floor of the court glared.
5. The ranges behind ended in an upright edge over the sea.
6. A day bed stood before the lens in `front` on a phone.
7. White roses were too large and hard.
8. The land behind the course was bare: two olive groves in rows and a belt of pines.
9. The blind end of the long wing: climbers and a hedge.
10. The phone's arrival was mostly grass: nearer the rose walk, with a bed before it.

## Figures, on the stand-in
| | Triangles in all | Allowed there | In the arrival | Shapes |
| --- | --- | --- | --- | --- |
| Low | 87,224 | 90,000 | 75,392 | 3.7 MB |
| Phone | 122,062 | 165,000 | 89,408 | 4.0 MB |
| Medium | 406,788 | 420,000 | 313,030 | 10.6 MB |
| High, Ultra | 406,788 | 480,000 (the judge) | 313,030 | 10.6 MB |

**Time.** There is no graphics card here. In software at High, 683x384, beside the first round on the same machine: the arrival takes 318 to 322 ms against 320 to 321, so the same; `front` takes 224 ms against 213, **5% more**. Whether 34 ms holds has to be measured on the card. If not, look first at the date palms and the rose bushes, which cost the most.

`npm test` (3,168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as the task says.

## What was looked at
After the last change: all views in their own light at Low, Medium, High, Ultra and on a phone (390x844 and 844x390), all views by day at Medium, and `--round` at Medium and Low. Most of these were looked at as sheets of small pictures, the arrival at High in full size.

**Not done**: it was not put beside `top-table` or Gleneagles in this round, nor beside a photograph. Not seen: the true land, a graphics card, the place inside the game itself, so long names, keyboard and reduced motion were not tried.

## To change in the shared files
As in the first report: in `frontend/world/sites.json`, `finca-cortesin`, `"look": 330` becomes `"look": 352` and `"width": 120` becomes `"width": 90`.

## To look at on the true land
- All that the first report lists. Low now has 2,776 triangles to spare under what was asked.
- The farm and its track in `far.ts` stand 3.1 km off in direction 348. See that the farm neither floats nor sinks, and that the track lies on the hill.
- The lower range stands 4.7 to 6.9 km off and the blue ones 12.6 to 15 km. Look for true hills that cut through them.
- The ground under courts and terrace is laid 45 cm below their floors.

## What others could use
`guests.ts` (people who sit, lie, swim and serve, in chosen clothes), `louvres`, `streak` and `caballete` in `finishes.ts`, `shutters` and `pierced` in `parts.ts`, and the olive and the palms in `plants.ts`.

## What I am not content with
- The pool from the arrival, and the south pool, are greyer than the near-black of the brief.
- The farm is only a few dots from the arrival, and hardly to be told.
- On a phone and at Low the old olives by the table have one thick trunk like a bottle, and some sprays stand out of their crowns.
- From `south` the front lies in shade, and is plain.
- The land to the south is still bare and sandy over the roofs; that is partly the stand-in.
- By day the east front lies in shadow. Players never see it by day.
