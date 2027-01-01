# place-town-hall: the Old Town Hall and the market place, Whitby

Branch `claude/place-town-hall`, from `origin/life/places`. All of it is in `frontend/src/world/places/built/town-hall/`, and nothing outside that folder was touched. It was drawn on the stand-in land only, by the processor, never on the true land and never on a graphics card.

## What is there
- **The hall**: grooved corner piers, 18 Tuscan columns round an open floor one sees through, the round stone stair with its green door, the window in three parts to the square and the built-up one to the street, gables with a worn shield and a round window, a slate roof, and the white turret with four blue and gold clocks at half past five, louvres, lead dome and golden fish.
- **The square**: flags, a ring of dark setts, cobbles and a stone drain in one finish; steps; the mayor's table with chain, ballot box, chair and robe; the promised bench with its ribbon; bunting that moves; ten stalls; the mayor with a loaf, stopped by three others; 36 people in all, two dogs, an accordion player, gulls, lanterns, flower boxes.
- **Round it**: the low white, blue and cream row with its tall brick end, the leaning white house and the lean-to, both streets, the gap down to the harbour, and a waterfront on its old wall. Every house leans a little its own way.
- **Far off**: the abbey, the church on the cliff with its graves, the 199 steps (so many at Medium and above) with people on them, the swing bridge, two piers with lights, the pale crescent, the west quay and the boats.
- **Light**: 21 June, sun 31 degrees up in the west, blue sky and white clouds, as the brief says.
- **Views**: `door`, `table`, `under`, `raised`, `steps`, `harbour`, and all six again for an upright phone.

## Figures, on the stand-in
| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 83,304 | 90,000 | 6.6 MB |
| Phone | 103,408 | 165,000 | 7.4 MB |
| Medium | 258,399 | 420,000 | 13.6 MB |
| High, Ultra | 258,399 | 600,000 | 13.6 MB |

Of any one place in the build, gzipped: 2.6 KB for the page and 25.6 KB for the worker. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says. No Go was touched or tested. No speed was measured.

## What was looked at
In the studio, in software: all six views at Low, Medium and Ultra, and on a phone upright; on a phone on its side all but `steps`; `door` and `raised` at High; by day all six at Medium and `door` and `table` at Low; `--round` at Low and Medium. Some of these were drawn before the last small changes. `top-table` was drawn in the same studio to compare with. Gleneagles was not drawn. I had no photographs, only the brief. The game's own page was not opened, so the keyboard, long names and reduced motion were not tried there; the place adds nothing to the panels.

## The twenty poorest things
First round, all mended:
1. The joints of the stone broke into black dashes.
2. The clock hid behind the gable. The turret stands nearer the front and is taller.
3. Bent walls showed cracks of light. Each house now leans as a whole.
4. Backs of houses were blank.
5. Brick and tiles were too orange.
6. The stage was a clumsy box, and nobody could see what lay on the table.
7. The chain sank into its cushion.
8. Somebody stood right before the lens.
9. The stair's door was lost inside the stone drum.
10. The harbour had no waterfront, only a beach.

Second round:
1. Turned by hand, the camera saw only roofs. It now turns 56 degrees either way.
2. Chimneys stood before the lens when turned.
3. Low was over its budget.
4. The hall was too yellow.
5. The clock's gold shone white.
6. Flags and setts met in a dotted line.
7. Lumps beside the shield looked like lemons.
8. House fronts were bare: flower boxes and pots.
9. The cliff was a bare green sheet. Hedges and gorse now, but see below.
10. The phone had a post before the lens, and no views of its own but the arrival.

## To change in the shared files
- `frontend/world/sites.json`, `town-hall`: `"look": 330` becomes `"look": 81`, and `"width": 16` becomes `"width": 24`. The spot does not move.
- `told.ts`: nothing has to change; the place brings its own town and land. For the plain version, `roofs: ['#8b563f', '#82503c', '#94624a', '#626468']` is nearer the truth.
- `dreams.json`: nothing. Its words fit what is built.

## Where it departs from the brief
- The front has seven steps, three broad ones below four, and the square lies 1.35 m under the floor there, not 1.8 m: three steps alone cannot climb that.
- The turret is 1.35 m behind the front of the hall, not 2.5 m, and its clock stage 2.6 m high, or the gable hides the dial from the square. Its tip is about 18.3 m over the floor, not 17.
- `door` stands 27 m off, not 24, to have the whole turret in the picture, and tilts a little more.
- The bunting hangs from the ledge over the columns. None crosses between the two lamp posts, where it would cut the hall in two.
- The second mood at ten o'clock is not built: a place has one light of its own.
- High and Ultra have the same shapes as Medium.

## To be looked at on the true land
- **Heights.** The square is built from nought at the middle of the hall (`LIES` in `measures.ts`), 0.4 m over a ground that we level for 46 m to either side. The cameras count on that. See that the two streets meet the map's at u -46 and 46.
- **The harbour lies at -9.6 m** (`SEA` in `measures.ts`). If the true water stands elsewhere, change that one number: the waterfront, quay, boats, bridge and piers hang on it.
- **The shores are guesses**: the waterfront at v 59, the west quay at v 204, the bridge 74 m long, the two piers and where they leave the land. Whichever does not meet the true shore has to move. See also whether the map has a bridge, piers, church, abbey or crescent of its own beside ours: the map's buildings are cleared only at the bridge, church and abbey, and nothing is cleared at the piers and the crescent.
- **The steps** (`climb` in `far.ts`) have a made-up course.
- Hedges and the wall on the cliff run straight over whatever the map has there.

## Not content with
- The houses behind are the map's kind, with painted windows: from `steps` they are still a crowd of boxes, and the slope before them is plain.
- People are simple up close, in `under` and `table`.
- Boats have no reflection. No spot of water mirrors the town at Ultra.
- At 45 degrees to the left, three chimney pots fill a corner of the picture.
- At Low the cobbles turn to plain grey from some ten metres off.

## For others
`draw.ts`: `plate` (a flat piece of any outline, with holes), `turned` and `tube` (smooth round things), and `welded`, which shares corners and took a third off the memory here. `house.ts` puts up a leaning old house from a few words. `people.ts` has people in several poses, a dog and a gull. `BENT` in `finishes.ts` gives a pattern relief without a picture.
