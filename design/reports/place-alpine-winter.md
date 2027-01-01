# place: alpine-winter

Branch `claude/place-alpine-winter`, from `life/places`. Everything is in `frontend/src/world/places/built/alpine-winter/`; nothing outside it was touched but this report.

## What is there
- **The light**: a clear morning early in February. The first sun is on the top 900 m of the Matterhorn, and everything else lies in blue shade with its lamps lit. The mountain's sunrise is worked out in its own finish, as the scene has one sun only.
- **The Matterhorn**, 8.8 km off in direction 237.5, 8% larger than true: four ridges that step and swing, the shoulder on the right, the head that leans, banded rock, snow on its ledges, and a cloud blown from the top (Medium and up).
- **The castle** of the board, built at full size: keep with a wooden gallery and lit windows all round, great hall with leaded windows, three round towers, walls with battlements, gate with torches, doors and portcullis, a court with a fire, stacked wood and a sledge. Snow lies thick on its roofs and has slid off in places.
- **The grounds**: a rocky knoll, a trodden path, the landing place with 16 lamps, a red and white helicopter, two skiers and a guide, two pairs of ski tracks, a snowy wood, saplings.
- **The valley**: the map's houses under white roofs, 20 chalets and 5 barns of ours, the church with its green spire, a stream, mist, some 380 lamps, and woods up to 2,200 m.
- **The skyline**: nine mountains, each from direction, distance, height and breadth; the ridges are worked out by formula. Seven are the brief's. The two in the east (directions 50 and 96) are rough guesses of mine.
- **Views**: `door`, `court`, `landing`, `over`, `village`, `above`; `door`, `court`, `landing` and `village` have one of their own for a phone held upright.

## Where the brief was not followed
- **The arrival stands at 35 and not at 58 degrees**, 116 m off, looking 228.5. From 58 the land is so high that the eye stands 35 m over the court, and the landing place falls out of the bottom of the picture. From 35 the keep rises against the sky, the mountain stands free to the right, and the helicopter and village lie under it. A phone stands at 48.
- **The landing place** is 48 m from the castle's middle in direction 354, not 40 m from the gate in direction 20, for the same reason.
- **Keep and hall** stand as on the board: seen from the gate the keep is on the left. The brief's "east gable" with three windows would have mirrored it, and the keep now covers that gable. The free west gable has two windows with a third over them.
- There is no evening mood: a place has one light of its own.

## Figures, on the stand-in
| Level | Triangles | Limit here | Shapes |
| --- | --- | --- | --- |
| Low | 89,508 | 90,000 | 3.9 MB |
| Phone | 149,404 | 165,000 | 4.7 MB |
| Medium | 403,802 | 420,000 | 10.6 MB |
| High, Ultra | 403,802 | 600,000 | 10.6 MB |

Gzipped: 5.4 KB for the page (of 8), 19.8 KB for the worker (of 40). These are the largest of any place, so they are ours or `top-table`'s. `npm test` (3,168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as the task says.

Seen in the studio, drawn in software: all views at Low, Medium, High, Ultra and on a phone at 390x844 by dawn; three views at 844x390; all views by day at Medium; `--round` at Medium. Not seen: the true land, a graphics card, or the place inside the game itself, so the keyboard, reduced motion and the speed of its pictures are untried.

## The twenty poorest things
First round, all mended unless it says otherwise:
1. The heads of the towers hung in the air over a gap.
2. Battlements had no backs.
3. The stones over the gate and the windows were drawn out of shape.
4. Snow blown on the walls looked like smears.
5. The skiers were dolls in loud colours, close to the lens. Calmer and further off, but still simple.
6. The lamps of the landing ring were far too large.
7. Rocks were flat grey blocks. They now have layers, cracks and snow.
8. The arrow slits showed a zigzag of lead.
9. The caps of the buttresses did not sit on their slopes.
10. Fine lines crawled over the woods far off.

Second round:
1. The river was a dark speckled snake.
2. The painted woods leaned like rain from the village. Better, not gone.
3. The village had no trees.
4. The helicopter's glass was flat brown.
5. Walls seen along their length lost their stones.
6. The fire bowl had corners.
7. The snow bank round the landing place was jagged.
8. Black saplings stood before a phone's lens.
9. A phone's view of the landing place cut the Matterhorn in half.
10. At Low the river had a gap, and the place was over its limit.

## To change in the shared files
- `frontend/world/sites.json`, `alpine-winter`: move the spot 605 m in direction 97 from the church; `"grade": "plot"`, `"look": 228.5`, `"width": 95`; `near` has to name what is near the new spot, with its `within`.
- `frontend/src/world/places/plain/told.ts`: `'alpine-winter': plot('A winter in the Alps', 'Zermatt, Switzerland', { town: ALPINE, firs: 0.85 }),` in place of the line with `setting` and `style: 'spire'`.
- `dreams.json`: nothing.
- Others could use, from this folder: `laden` and `pillow` in `build.ts` (snow on roofs and ledges), `pierced` (pointed windows through thick walls), `shapesOf` (the whole kit for shapes set down many times), the snowy conifers in `grounds.ts`, and `fieldstone`, `boulder`, `leaded` and `flame` in `finishes.ts`.

## To look at on the true land
**It counts on the spot having moved.** At the church it would stand in the village.
- The maps show summer, so our own sheet of snow lies over the whole land, and `sunk` in `measures.ts` lets the pack's ground down under it. Where green comes through, raise `sunk` there. Whatever else stands on the ground beyond 130 m has to add it, as `snowAt` and `farSnow` do.
- Between directions 222 and 254 the land is held down (`kept` in `land.ts`), so that nothing hides the Matterhorn. See that no real ridge is cut too hard.
- The mountains are added to the true ones by taking the higher of the two: look for doubled summits, above all in the two eastern ones.
- The stream follows the lowest line across the valley, and the streets of the map lie hidden under the snow. Compare the stream with the real river.
- Our chalets clear only the house where they stand. They may meet a neighbour or stand in a street.
- Woods grow by slope and height and not from the map. See that none grows among houses.
- The heights of the eyes in `village`, as they are given over the lowered ground.
- Low is 492 triangles under its limit here. If the true land takes it over 120,000, take the far trees first (the last number in `most`, `grounds.ts`).

## What I am not content with
- The people.
- The painted woods from anywhere but the castle, and by day, when they are grey.
- The houses of the map have flat roofs of white and not half a metre of snow; only ours have that.
- The land between village and mountain is the stand-in's, and dull.
- The line where the sun begins on the Matterhorn is a little too level.
