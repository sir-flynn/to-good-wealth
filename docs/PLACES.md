# Building a place

A dream can be flown to. Every place has a pack of true land: its ground, streets, trees, water and the houses around. What makes it
worth the journey is built by hand, in a folder of its own. The White House (`top-table`) is the example to follow.

The bar: put its picture beside Gleneagles and beside a photograph from the same spot. Someone who knows the place names it at once, and
nothing in the picture looks poorer than Gleneagles, at any level of graphics.

Ask for the brief first. Whoever hands out the work writes one for each place: how the land slopes, what the neighbours are and how high, where
the sun sets, what people photograph. They hold the maps too, and must draw every place on its true land before it is done: that differs from
the studio's stand-in. `npm run world:studio -- <id> --new` then makes the folder, with a small house in it to change piece by piece.

## Where somebody lives

There are briefs for homes too, with an invented house. Invent everything: its measures, its garden, what stands near. Name no source, no true measure, no
position, no street and nobody. Of the true land only three things are told: how steep it is, in round steps (5%, 10%, 15%), which of the eight
points of the compass it falls towards, and what grows there. Ask for no more, and write no more down.

- `--new` knows a home by `sites.json`, and begins it with words and land that say nothing.
- `country.ts` gives the slope and the colour of the ground. Houses, streets, areas, water or a sea fail the tests: they are how a map's own things are
  drawn. Water and trees that you made up go under `invented`.
- A number with four decimals, a latitude or a longitude anywhere in the folder fails them too, in a remark as well. Nobody can tell one from a position:
  write `Math.PI * 2` for a whole turn, and `9e-4` in a shader.
- A player sees nothing of the pack there but its bare ground. So what is to be seen, a neighbour's wall or a lake, is built in `making.ts`, and made up.

## The folder

`frontend/src/world/places/built/<id>/`, with the id from `frontend/world/sites.json`. It is found by its name: there is no list to add to.
Touch nothing outside it unless the kit lacks something others will need too, and then add it in a file of its own.

| File | What it holds | Fetched |
| --- | --- | --- |
| `shown.ts` | `shown`: hour of the day, views, lamps, floodlight, finishes of its own | by the page, for this place alone; under 8 KB |
| `making.ts` | `made`: what to clear, the shape of the ground, how land and town look, and `build` | by the worker, for this place alone; under 40 KB with what it imports of the kit |
| `country.ts` | `country`: rough land that stands in for the pack. All three must be there | never by a player: only the studio and tests |
| `measures.ts`, `house.ts`, `garden.ts`, ... | the parts of it, as many as make it easy to read | with the two above |

`built/kind.ts` says what each may hold. `shown.ts` must not import what only the worker needs.

A folder is code, and runs with all the rights of whoever draws, tests or builds it. It holds `.ts` files alone, which import only from `three` and from
within `src/world/places`, and use nothing of the page, the network or the computer: no `import(`, `fetch`, `Worker`, `eval`, `window`, `document`, `process` and the
like, nor the loaders of three.js. `npm run world:folders` says so, before the tests and in Check, and the studio draws nothing until it is content. It is a tripwire and not a fence, and somebody who means harm gets round it:
**read a stranger's folder, all of it, before you run anything.**

## Axes and measures

Metres. `u` is east, `v` is **south**, `y` is up from the ground at the spot on the map. `turn` (the same in both files) turns them
anticlockwise, so that a front can lie along `u`. Write down first, in `measures.ts`, what you found out: length, depth, heights of floors,
eaves and ridge, how many bays and how far apart. Two or three public sources; proportions read from several photographs. Learn facts and
draw our own: copy no text, picture, drawing or map. No logos, no signs of brands. Where somebody lives, invent the house, and put nothing
in the repository that says where it is.

`npm run world:guard` refuses long lists of points, for that is how maps are written: here also more than 60 spots in one list or 240 in one file as
`at: [u, v]` or `oval([u, v]`, a list that goes round the corners of a building, and packed numbers. Pictures go nowhere near a folder. Draw grounds from curves and boxes: `oval`, `rect` and
`flat` in `built/curves.ts`, `arc` in the kit. Never let a place past the guard by adding it to a list there.

## Building it: `build(work)`

**A face shows from one side only.** Every overhang, parapet, eave and roof needs its underside and its back, or a thin line floats in the air where somebody
looks from below or behind. The small house of `--new` shows how: a soffit, a fascia, and boards at its gables.

- `k` builds what is solid. Name what comes next with `k.group = 'own ...'`. Outlines run clockwise seen from above, with the outside on the
  left as you walk; `wall(a, b)` faces outwards when the house is on your right. `k.front` is a wall with openings; `sweep` runs a moulding
  round a corner; also `box`, `cap` (flat, face up), `quad` (anticlockwise seen from the front), `lathe`, `cornice`, `parapet`, `pane`.
  `k.trim` colours sills and reveals. `k.fine` is false on small screens: leave out mouldings there, never whole parts.
- `kit/building/classical.ts` has columns, Ionic capitals, entablatures, window surrounds, arches, soffits, railings and stairs.
- `plant(kind, trees, ring)`: broad, fir, bush, laurel, spruce, palm, date, cypress, olive, umbrella, acacia, birch, poplar, magnolia, cedar,
  maple. Ring 2 is as usual, 1 for shrubs and what stands further off, 0 for dots, 3 for the half dozen nearest to whoever arrives: they keep
  every leaf at Low and on a phone. `NATURE[kind]` says how wide each grows for its height.
- `at(u, v)` is the height of the ground. Always stand things on it: the true land is not the studio's.
- `lamps.push({ u, v, y, round })` gives glass, glow and light on the ground. `cars`, `people` and `flowers` are
  left out at Low and on a phone. So whatever carries the foreground must be built, or planted with `flowers(spots, 'flower', true)`, which
  are there at every level. Fewer and larger ones do on small screens. Paint bare soil under them, never flowers.
- `alongLine` (`kit/land/rows.ts`) makes hedges, garden walls and railings that follow the ground. It is lit as a curve where the line
  turns by less than 30 degrees at a time, so give an arc enough steps (72 for a ring), and close a ring by ending where it began.
- `merged` (`kit/merge.ts`) makes one geometry of several of three's own, which `fromGeometry` (`kit/shape.ts`) then turns into a shape.
- `Solid` (`kit/building/Solid.ts`) draws pipes, plates, skins and turned things that share their corners: ships and whatever floats.
- Things set down many times (capitals, tables, boats): `to.crowd(to.shape(key, draw), stands, { name, frame: 'building', finish })`.

Finishes: `painted ashlar rusticated stucco brick boards logs concrete paving` and Gleneagles' `harl stone rubble` for walls;
`slate pantile thatch seamed lead snow` for roofs; `gilt steel gloss canvas curtain iron white railing baluster hedge rock water pond lagoon jet`.
`turned` is a balustrade of round balusters, for `k.parapet`; `slabs` a floor of great pale stones; `foam` the rings under a jet.
`pond` is the water of a basin. `dark: true` on an opening keeps its window unlit.
A finish of your own that has holes or blows about goes through `loose` (`kit/finishes/patch.ts`), or High takes it for a wall and darkens corners behind it. What is
`transparent` needs no mark. Give it a name of its own, never one of the kit's.
`drawn` (`kit/finishes/drawn.ts`) makes one from a few lines of GLSL over the metres of its faces. Change a shader with `patch`, never with `.replace`, which says nothing when its text has gone.
`smooth`, `clamp`, `mix`, `noise` and `rough` are in `kit/noise.ts`, and `Mould` in `kit/Mould.ts` makes stones and stems: no place needs its own.
What is built is drawn first, then leaves and whatever is `loose`, and ground and water last, so that nothing is worked out where something stands before it. A great sheet of
ground or water of your own goes through `under`, in the same file, to be drawn with them. A sheet on the ground that writes no depth has to be `transparent`, or the whole place is drawn in the order in which it was built. Solid things are drawn in the order in which the place first names their finishes: begin with the largest and nearest.
Use the colour a thing has in shade at noon, not at sunset: the light adds the rest. Nothing is paler than `#ebe7dc`, or it burns out.

## Land, town and light

- `clears` leaves out what the map has where you build: houses, trees, streets, hedges, water, or only some of them with `of`.
- `ground(u, v, y, was)` levels a terrace or a pool. The pack has a point every 9 m; ask for `finer` near the house if a step is needed.
- `has: ['ground']` or `has: ['sea']` leaves out the usual one, where the place lays its own from its middle to the haze. Not where the usual one is seen through yours.
- `look.land.base` is the colour the ground really has: sand, rock, snow, dry grass. `kinds` overrules parks, paving, beaches.
- `look.trees` is the mix that grows there, `look.town` its walls, roofs, storeys, shutters, shopfronts, and `snow` in metres on its roofs. `shown.town` repeats those of the
  windows (`shutters`, `trim`, `shops`, `dressed`) for the page. Build the two or three neighbours that everybody knows simply, yourself. `shown.water` is the colour of the sea or the lake: a lagoon is `#1f9a9c`.
- `paint(pen, at)` paints lawns, drives and beds in u and v, over the square `near`. A smaller square is a finer one: 300 m or less.
- `air`: `golden`, `dusk` or `blue`, the day of the year, sunset or `morning`. The sun stands where it does there. Choose the day on which it
  falls on the front you look at. `haze`: 0.4 for clear mountains, 2 or 3 for wet or dusty countries.
- `washes` are floodlight on walls (not on ground or leaves), cheap, at every level: at most four, strength about 0.2. `pools` are real lamps, dear, the most
  telling first: two on small screens, four at Medium and High, six at Ultra.
- `mirror` is a spot on the water that mirrors the place at Ultra.
- A lake that is nothing but a mirror, at every level: make one in its finish with `keep(createMirror(side, height / 10, { lake: true }))`, read `uMirror`, `uMirrorAt` and `uMirrorNear`, and mark the finish with
  `mirrors` (`light/mirror.ts`, and see `lake-cabin`). What it leaves out says so itself: `unmirrored` on a part, `to.unmirrored(() => …)` round several, and `behind` in `making.ts` for what the map gives. It is drawn
  before the picture, and only while the lake is in view and near. Whatever else a finish draws into goes through `keep` with its `bytes`, so that it is counted.

**At Low no shadow holds the sun back.** Grass and leaves that have it behind them are held down by the kit there, so paint them as they are at noon
and look at Low from the side the sun is on.

**The map's own ground is never the foreground.** It is a blur from the air, good from 200 m. Wherever a hand can bring the camera, build the kerb, the
paving, the wall, the water's edge and the planting, and paint the rest with `near`.

## Views

**Look straight at every front, by day.** Pale columns before a pale wall pass every test and still vanish: make the wall behind them darker than they are,
and the ceiling over them. Dusk hides this.

`door` is where the journey ends: stand where the best photographers stand, with the whole building, what lies before it, and sky. Something
near (flowers, water, a wall's end) and something far. The lens is in degrees from top to bottom: 15 to 25 from far away, up to 45 close by.
A phone held upright stands 14% further back: give it views of its own in `upright`, nearer and lower, with something in the lower third. Add
four or five others, close and far. Players turn the camera. It rises over your roofs by itself, and trees in its way melt, but look: `--round`.

## The levels

| | Triangles | Shapes | What it adds |
| --- | --- | --- | --- |
| Low | 120,000 | 10 MB | whole and right in shape, colour and light, without shadows |
| Phone | 200,000 | 10 MB | shadows |
| Medium | 500,000 | 22 MB | finer shadows, mouldings, people, flowers, cars, four lamps |
| High | 824,000 | 22 MB | corners and the feet of walls darken softly |
| Ultra | 824,000 | 22 MB | finest shadows, six lamps, water that mirrors |

These hold the pack too, which takes up to a fifth of Medium, and the tests build every place on its stand-in and on a full pack as well. High draws
the scene twice and Ultra up to three times when the camera is near, and the studio counts all of it. The White House has 119,000 at Low and 447,000 at Medium on its true land. Low is the tight
one: look there first if something has to go, and let it be trees far off, never part of the building.

## The studio

```
npm run world:studio -- <id>                        # the arrival, in its own light and by day
npm run world:studio -- <id> --views --level low    # every view; also medium, high, ultra, phone or all
npm run world:studio -- <id> --view door --moods dusk --keep <folder>
npm run world:studio -- <id> --round                # turned by hand all the way round, far and near, on one sheet
npm run world:studio -- <id> --turn -60 --zoom 0.45 # any other spot; --parts says what costs most
```

No map and no graphics card is needed. `country.ts` stands in for the land: give it the slope, the water, the size of the neighbours. Where
there are maps, `WORLD_DIR=<folder>` shows the true land, with the maps that the place borrows from its neighbours, if they are those that
`world/world.lock.json` lists. Pictures of it stay out of the repository, and `--keep` refuses a folder in it; `SMOKE_ANGLE=d3d11` or `metal` uses the card, `--pace` times it, and `--without "own trees,jets"`
says what those parts cost. A busy computer may take twice as long: time Gleneagles in turn with it, several times, and compare the best. Look, compare
with photographs, mend, and look again. Daylight shows wrong shapes and faces turned inside out; dusk shows what is burnt out or lost.

## From one branch to another

`node tools/places/bring.mjs <id> <branch or commit>` in `frontend` brings a place over as files: its folder and its reports, and nothing else of the branch. Never merge one:
its earlier drafts would come along, and the guard reads them too. It runs nothing of the place, and lists what in it breaks a rule.

## Before it is done

- `npm test`: `built/trying.ts` tries every folder at every level: budgets, broken numbers, unknown finishes, what stands before the lens, turned too.
  `PLACE=<id> npx vitest run src/world/places/built` tries one alone.
- `npm run world:shaders -- <id>`: a card takes every shader of it, at Low and at High. Tests without a browser cannot tell.
- `npm run typecheck`, `npm run world:folders`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget`, which names the heaviest place.
- All views seen at Low, Medium and Ultra at 1366 by 768 and on a phone, and `--round`, on the stand-in and on the true land.
- No picture, map or measure of a private home is in the commit.
