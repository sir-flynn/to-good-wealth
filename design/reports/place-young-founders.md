# place-young-founders: the young founders school, built by hand

Branch `claude/place-young-founders`, from `life/places`. Everything is in `frontend/src/world/places/built/young-founders/`, and nothing outside it was touched but this report. It was drawn on the stand-in land only, in software, never on the true land and never on a graphics card.

## What is there

- **The school**: three storeys of red brick in Flemish bond with burnt headers, buff bands, wings and a middle bay under curly gables, the round window, the bell turret, chimneys, and windows that one looks through into lit classrooms. Six glazed doors to the exchange hall under the price board: a row for each stall, four prices on plates, up or down. At Ultra the plates turn.
- **The yard**: the trading ring with its caller and nine pupils, five striped stalls with goods and sellers, the girl at the flip chart with seven on stools and the visitor, lamps on strings, wall, railings, gate and trees. A ball court behind the school.
- **Both market halls**: iron columns with leafy heads, panelled screens, arched iron with rings, cut fringe, gables with round-headed lights, crossing naves with strips of glass, and lit halls behind the panes.
- **The streets**: asphalt, setts and flags still wet, which show the lit fronts at every level; kerbs, yellow lines, lamps, buses, cars, bicycles, a cyclist, walkers.
- **Round about**: the pub and the row of houses opposite with shops, the old free library, flats with courts, warehouses, both sides of Deansgate, the long railway warehouse, and the gardens with the Roman gate.
- **Skyline**: the thin glass tower with its break and its blade, the brown tower, four of glass, the town hall's spire, and four viaducts with a tram.
- **Light**: dusk, day 265, sun 5 degrees up along the street. It reaches the gables and the turret; the yard lives by its lamps.
- **Views**: `door`, `ring`, `lesson`, `market`, `above`, `gardens`. All but `above` have one of their own for an upright phone.

## Figures, on the stand-in

| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 86,641 | 90,000 | 7.8 MB |
| Phone | 104,293 | 165,000 | 8.2 MB |
| Medium | 258,768 | 420,000 | 18.3 MB |
| High, Ultra | 258,768 | 600,000 | 18.3 MB |

Of any one place, gzipped: 7.2 KB for the page, of 8, and 24.1 KB for the worker, of 40. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. After that run one change was made, a bicycle left out on small screens, and the tests of built places and the types were run again. Check was not started, as the task says. No Go was touched. No speed was measured, as there was no graphics card.

## What was looked at

In Chromium, drawn in software. `door` at all five levels. All views by dusk at Low, Medium and Ultra and on an upright phone (390x844); `door` and `ring` on a phone on its side (844x390); all views by day at Medium. `--round` at Medium by dusk, far and near, several times. The arrival was laid beside that of `top-table` at Medium and Low at the end. To my eye it stands beside it; nobody else has judged it. Gleneagles needs maps and could not be drawn, and I had no photographs: proportions come from the brief. The game itself was not run, so the keyboard and reduced motion were not tried there. The place adds no controls and no words.

## The twenty poorest things, all mended

First time:
1. The wet ground was missing altogether: its shader did not compile.
2. A street lamp stood before the school.
3. Lit windows, halls and the board's figures were burnt white.
4. The brick went crimson at dusk.
5. The hall's glass was blank cream: no iron and no lamps behind it.
6. The tower looked like shingles and not like glass.
7. Market roofs were striped like awnings.
8. A leaf of the gate stood before the lens at the ring.
9. A pupil hid the girl at the chart.
10. Flowers were like torn paper.

Second time:
1. The tower's top was cut off.
2. Rings in the nearest iron were octagons.
3. People inside the rooms broke up into dots.
4. Trousers came through jumpers.
5. Reflections in the street ended in a hard line (softer, not gone).
6. Flagstones had dotted lines along their rows.
7. The phone looked through a gate pier at the ring, a lamp post at the market, and an empty road at the arrival.
8. Chimneys stood before the lens when turned.
9. Two walkers were cut off at the foot of the arrival, and the road was empty.
10. Blank backs of houses, bare roofs and a bare court behind the school.

## To change in the shared files

- `frontend/world/sites.json`, `young-founders`: move the spot 57 m at 293 degrees: `"lat": 53.47632`, `"lng": -2.25247` (from 53.47612 and -2.25168). `"look": 0` becomes `"look": 90`, which is the way the arrival looks. `"width": 50` becomes `"width": 60`. The maps `young-founders-3` to `-6` are centred on the old spot; whether they move is for whoever bakes them.
- `told.ts` and `dreams.json`: nothing.

## Where it leaves the brief

- **The lower market stands at 293 degrees and about 71 m, not at 248 and 86.** At 248 it would lie across the street, on top of the Roman gardens. In the row it is one lane from the school, as the brief says elsewhere. `LOWER` in `measures.ts` is the one place to change.
- **The arrival** looks 90 and not 78, from 5.2 m, with a lens of 59 degrees. Only so are the school, the upper hall and the whole of the tower in one picture. The tower leans a little, as it does for a wide lens.
- **The upright arrival** stands to the left of the gate. From straight before it the gable hides the turret.
- The tree at the left front corner is left out, as it hid the stalls from the arrival. Low has some dozen pupils and not 8. Opposite there is a gap for the gardens.
- **High and Ultra** have no more shapes than Medium: only the kit's corners and shadows, and the plates that turn. The goods, railings and iron columns are there from Medium up.

## To look at on the true land

- **The halls.** Our two stand in place of the map's. See that the map's are gone and that ours lie on their outlines. Where a true one is not square to the street, `UPPER` and `LOWER` have to give way.
- Everything of the map is left out from u -178 to 218 and v -134 to 156 in our axes, and within 34 m of the tower. Look for gaps along that edge, streets that end in the air, and a doubled tower.
- The ground is laid level at the height of the spot, to some 110 m from the middle, and finds its own within about 36 m more. See that no bank lies there, above all in the south, where the land falls to the canal.
- The viaducts stand on the land as it lies, with their tops at 12 to 18 m over the spot. The map may have its own railways and water there. The canal basin is not built.
- The houses, flats, warehouses and blocks are typical ones on made-up plots, not the true ones.
- Low has 3,300 triangles to spare under what was asked. If the true land is heavier, take the iron of the viaducts first.

## What I am not content with

- The reflection of the upper hall still ends rather abruptly in the market view.
- Seen from a few metres the pupils are smooth dolls, and hands have no fingers. By day their backs show faint stripes of shadow; players never see the day.
- A hand comes no nearer than 38 m, because nearer than that it stood at a gable behind the school. The other views make up for it.
- The cars and the far blocks are plain from close to.
- The page's 7.2 KB leave little room for more finishes.

## Of use to others

`people.ts` (pupils in everyday clothes, with poses for pointing, sitting, serving and holding something up), `Rooms` in `parts.ts` with `rooms` in `finishes.ts` (windows one looks into), `wet` in `finishes.ts` (wet setts, flags and asphalt that show lit fronts), `lights` in `parts.ts` (lamps of any colour on ground of any height), and `hall` in `halls.ts` (a Victorian iron market of any size).

The studio needs the browser of Playwright's own version. Another was installed here, and it was pointed to that from outside the repository.
