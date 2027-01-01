# childrens-library: Dokk1 at Aarhus, and our new wing of books

Branch `claude/place-childrens-library`, from `life/places`. All of it is in `frontend/src/world/places/built/childrens-library/`; nothing else was touched. Looked at on the stand-in land only.

## What is there
- **The library**: the slice with its seven sides, folded in long flat triangles between a foot that climbs and falls, a widest line and the roof. Strips of metal, and one band of windows that slants with the folds. Under it a soffit with round lamps, two glass floors with oak, bookcases in rows, red and yellow chairs, columns and the bronze bell, and the roof with solar panels and three rooflights.
- **The deck** on slanting columns with its railing, a running track, seats, lit doors and bicycles below, and three stairs that fan out, with deep steps to sit on.
- **Our wing**: nine closed books with bands and gold lines, one of them leaning, the way in under a book that lies across, and a cover with the house and the sun. Nobody can read a letter on any of it. At its end the story room, under a book laid open on its face: the round carpet, forty children leaning forward (18 at Low), and the one who tells it, with the bear on one hand.
- **The play deck**: the bear with its slide, ice floes, a dragon, an eagle, a volcano, hammocks and an ape. Low has the bear and the floes alone.
- **The quay**: the open book with its paper castle, easels and a small table, a pile of books to sit on, a coffee cart, chalk on the square in the west, tyres, ladders, lamps, two rowing boats, the tug, the white boat and the two-master.
- **The town**: cathedral, town hall tower, customs house and shed, the offices, the tall tower, the silos, trams and a bus, the low bridge, and the white flats across the water.
- **The light** is half past nine in the middle of May, by `golden` with `morning`, `up: 35` and a `change`. Lamps in the rooms burn by themselves all day.
- **The water** works out what it mirrors (slice, glass floors, stairs, story room, bear, each book in its own colour, the wall), so the library stands in the harbour at every level. Ultra has the kit's true mirror in its place.
- **Views**: `door`, `books`, `carpet`, `castle`, `bear`, `play`, `stair`, `above`, `town`, each with a view of its own for a phone held upright.

## Figures, on the stand-in
| | Triangles in all | Allowed there | In the arrival | Shapes |
| --- | --- | --- | --- | --- |
| Low | 81,157 | 90,000 | 78,029 | 4.6 MB |
| Phone | 158,743 | 165,000 | 132,066 | 6.0 MB |
| Medium | 342,060 | 420,000 | 325,483 | 7.4 MB |
| High | 342,060 | 600,000 | 325,483 | 7.4 MB |
| Ultra | 341,818 | 600,000 | 325,241 | 7.4 MB |

Some 45,000 of Medium are the ground of the stand-in, and its trees are more. The page fetches 6.0 KB of 8, the worker 26.6 KB of 40. **No pace was measured**: there was no graphics card. Time the water first (it fills a third of the arrival, and its shader is the dearest thing here), and then the number of goes, 219 at Medium where the White House has 106.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

## What was looked at
In Chromium, drawn in software, an older one than the repository pins. At 1366x768: all nine views at Low, Medium and Ultra, and at Medium by day too; at High `bear`, `castle`, `stair`, `above`, `play`, `town`, `door` and `carpet`. Phone: all nine upright at 390x844, and four on its side at 844x390. `--round`, far and near, at Low and Medium. Small mends came after some of these; the last pictures were `play`, `door`, `castle` and `stair` at Medium, and `play`, `door` and `bear` on a phone. **Not run: the game itself**, so the journey in, the keyboard and reduced motion were not tried.

## The twenty poorest things, and what became of them
First round:
1. The books in the water had pixelled edges and wrong colours: soft edges, and the colours of the row itself.
2. The slice lay in the water like the lines on a map: smaller waves, which sway more up and down than aside.
3. A dark wedge lay across the harbour, mirrored from a wall that did not end: it ends where the quay does.
4. By hand one could turn onto the bare roof: 100 degrees either way, and no nearer than 46 m.
5. The offices were a grid of holes: dark bands between ledges.
6. The stairs in the west were one grey sheet: shade at the foot of each step, and people on them.
7. A phone had far more room than it used: it now gets nearly all that a desktop has.
8. One saw out over the back wall of the story room: a gable closes it.
9. Green hills like a golf course, and sea under the customs house: duller, wooded, and dry.
10. The easels hid the children on the carpet: moved along, before the books.

Second round, beside `top-table`:
1. The whole was pale and flat next to it: deeper sky, warmer sun, darker stone.
2. People had wings for arms: shoulders, and elbows closer in.
3. The bands on the books were faceted like tyres: lit as curves.
4. The weave of the cloth was coarse close by: half as strong.
5. The deck was bare: the track, seats and shrubs.
6. Brown boards under the deck: glass, with lit doors.
7. The side of the stairs was a blank wedge: holds to climb by.
8. The back of our wing was a blank wall: round windows, framed in the colours of the books.
9. The wall of the quay was empty: tyres, ladders and life rings.
10. The pool of the floes was dark, as its face was lit the wrong way round: mended for every flat face.

## Where it differs from the brief
- **The wing stands 88 m out, not 48 m.** By the brief's own seven sides, 48 m in direction 62 lies inside the building. It is also longer, about 37 m, as the story room has an end of its own.
- **The story room** has a book for a roof and faces the water beside the stairs, so that the children are seen on arrival.
- **Ten books stand, not nine**: nine with their backs to the water, and the one with the picture turned to show it.
- **The arrival** is 144 m out, looks at 232 and has a lens of 41 degrees, 6.5 m over the sea. The tall tower shows more than its tip over the slice; that is what the brief's height and distance give.
- **No evening**: a place has one hour of its own, and the brief's first is the morning.
- **Ultra** has no moving floes.

## What has to change in the shared files
- `frontend/world/sites.json`, `childrens-library`: `"look": 250` becomes `"look": 232` (the brief has 228; this is how the arrival looks now), and `"width": 90` becomes `"width": 95`. The spot stays.
- `told.ts`: nothing. Its `town` is overruled by `look` in `making.ts`.
- `dreams.json`: the words are right. Its position is 415 m off, by the brief, and harmless; to put the pin on the building, take `lat` and `lng` from `sites.json`.

## To be looked at on the true land
- **The edge of the quay.** `dry` in `measures.ts` draws our own, and `ground` shapes the land to it within 420 m. Compare it with the map's shore in the north, and along the river in the south.
- **The height of the sea.** Ours is 2.5 m under the quay (`SEA`). If the pack puts it elsewhere, change `SEA`; the water's shader has 2.5 written into it.
- That the map's own library and the buildings we made are gone (`clears`), and that the road and the trams in `paint.ts` and `town.ts` lie on the true ones, 97 to 129 m west.
- That the houses of the old town do not stand in the cathedral or the town hall.

## Others could use
`Solid.ts`, which is ocean-watch's with flat facets added (`loft`, `sheet`), and `people.ts`: children and grown-ups who sit, stand, walk and reach, for about 430 triangles each.

## What I am not content with
- The people are toys when seen from as near as in `castle`.
- From `stair` the building is in its own shade, as it is at that hour. It is the plainest of the nine.
- The land behind the town is the stand-in's, and looks it from `above`.
