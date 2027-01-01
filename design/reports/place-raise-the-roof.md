# Biete Ghiorgis and its new roof, built by hand

Branch `claude/place-raise-the-roof`, from `life/places`. All of it is in `frontend/src/world/places/built/raise-the-roof/`. It was drawn on the stand-in land only, in software: never on the
true land and never on a graphics card.

## What is there
- **The church**: a cross 12 by 12, cut down 12 into the rock, its walls leaning in by 1 in 40, three mouldings right round, twelve upper windows with a pointed head, a cross and curling
  leaves, nine blind ones with beam ends, three doors on the western side, the main one in a deep jamb with seven worn steps, three steps and a skirt at the foot, and three crosses one within
  another on the roof. Lichen grows under the mouldings and on the west and south.
- **The pit**: 22 by 22 with rough walls, streaks, holes at the foot, a small green pool with reeds, and the tunnel. A trench with stepped floor comes down to it from the south-west.
- **The new roof**: a cross of four gabled arms on eight masts that stand on the rock. North and east are boarded, with a bronze cap; south and west are open rafters with the first boards
  nailed on. Braces, bronze shoes, a lantern under each gable.
- **Round it**: the sheet of bare rock with cracks and puddles, the new dry wall, planks, bench, drawing, lime, rope, ladder and yellow hat, ten chairs under the east arm, people in white
  cotton, two umbrellas, candles at the main door, olives, junipers, thorn and gums, terraces with dry walls and small fields, sixteen round houses and knots of small ones with iron roofs,
  and the rain that has just gone over, before the mountains.
- **Views**: `door`, `pit`, `above`, `trench`, `chairs`, `valley`; upright ones for all but `above`.

## Where it differs from the brief, and why
- **Light**: an afternoon in June, sun 37 high in the west-north-west, in place of the morning. In the morning every wall that one sees from the arrival is in shade. The rain hangs in the east.
- **Roof**: eaves 4.9 and ridge 6.9 above the church, not 2.6 and 4.6, as the rock in the north stands 2 above it and the masts there would have been stumps. The arms run out to 14.2, over
  their masts, so that the chairs stand dry on the rock beside the pit: under arms of 9 there is only the pit.
- **Arrival**: on the corner of the church, looking to about 53, from about 11.6 above its roof. From 222, rafters stood in the line of sight.
- **Crosses on the church**: bands of 0.4 to 0.5 with gaps of 0.45, as three of 0.7 do not fit in an arm 5.2 wide.
- The rafters of the west arm throw no shadow. It fell on the carved crosses, and nobody could read them.
- The trench is 13 long, not 25, as the rock ends there. The old olive stands elsewhere, as the camera would have stood in it.

## Figures, on the stand-in
| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 79,137 | 90,000 | 3.3 MB |
| Phone | 111,619 | 165,000 | 4.0 MB |
| Medium | 407,072 | 420,000 | 7.7 MB |
| High and Ultra | 501,616 | 600,000 | 8.9 MB |

Passed here: `npm test` (3,168, and 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget`. Check was not started, as the task says.

## What was looked at
All views at Low, Medium and on a phone held upright; `door`, `pit`, `chairs` and `trench` at Ultra; `door` at High; `door`, `pit` and `chairs` on a phone on its side; by dusk and, at Low and
Medium, by day; and `--round` at Medium by both. Put beside `top-table` from the same studio at Medium. Not looked at: the flight there, the game's own page round it, and less movement.

## The twenty poorest things
First time:
1. The ground of the map stuck up through the rock as green flaps. The land is lower there now, and the trench is a smooth curve.
2. Shadows of rafters hid the crosses on the roof.
3. Lichen like camouflage, all over and too yellow.
4. The dry walls looked like red brick. They have a finish of their own.
5. No sky from the arrival, and it stood askew. It was moved to the corner and looks higher.
6. Pits in the walls like dark commas. Smaller and fainter.
7. Two great black junipers in the middle of the picture.
8. The ends of the boards at the valley were a saw.
9. Somebody stood inside the post of the main door.
10. Boulders like mushrooms on the bare rock.

Second time:
1. At Low and on a phone crowns hung in the air without stems. They have stems.
2. The phone's view of the chairs looked through the ring wall, and then from under the rock.
3. Dark blots on the sheet of rock at Low, from a shade that belongs in the pit.
4. A green patch in the north wall of the pit, where a hole went back to the map's ground.
5. The pool was a blue swimming pool.
6. Houses in one straight row like a motel. They stand in knots round yards.
7. The town's walls were orange.
8. The land behind was one plain green. It has little fields, ploughed earth and paths.
9. The bare rock was a blur close to. It has grit.
10. The rain was a row of stripes.

## To change in the shared files
- `frontend/world/sites.json`, `raise-the-roof`: `"look": 90` to `"look": 53`, and `"width": 14` to `"width": 28`, as the pit and the roof are wider than the church.
- `frontend/src/world/places/plain/told.ts`: nothing has to change. But `toldOf` says "The real place; the buildings are ours." Better here: "The real place. The new roof is our own idea: the true church has none."
- `dreams.json`: nothing.

## To be looked at on the true land
- That the land meets the rock between 36 and 78 m (`landAt` in `land.ts`). Inside that the slope is ours: 0.215 up to the north-east.
- That nothing of the map is left within 92 m, and no house within 300.
- The ridge in the north-east from `door`: if it is higher than in the studio there is less sky, and `to` has to rise a little.
- Triangles at Medium: only 13,000 are left below the limit for the stand-in, though 93,000 below the true one. Grass (83,000) is the first to thin.
- The map's own trees have no stems at Low in their plainest shape, as ours had not. That is the kit's.
- The colours of the fields against the maps beyond 100 m.

## What others could use
- `sheets.ts` and `noise.ts` are copies from `seven-wonders` on its branch. They should be one file in the kit.
- `drystone`, `timber` and `ironSheets` in `stone.ts`, `beam` in `timber.ts`, and the stems in `around.ts`.
- Rain takes the finish name `jet`, as `seven-wonders` does with its dust, so that it is passed over where the shade of corners is looked for.

## What I am not content with
- From `door` the foot of the church and its main door are hidden by the edge of the pit. `pit` shows them.
- From `valley` the plains are one bare green slope on the stand-in, where the brief has far blue ones.
- The people are of a few shapes and do not move.
- Close to, the edge of the trench is a smooth roll, and at Low its open end shows a seam.
- On a phone held upright `chairs` shows only half of them.
- Under planks that lie in the wet, the shadow has a faint pattern of dots.
