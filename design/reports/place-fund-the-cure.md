# place: fund-the-cure

The research centre on its campus, in `frontend/src/world/places/built/fund-the-cure/`. Nothing outside the folder was touched but this report. All of it was seen on the stand-in land only.

## What is there
- **Two arms of laboratories**, bent in at the waist like a chromosome: three storeys of clear glass with slim fins, deep steel service bands with a bronze line and louvres, a thin white roof with a lit underside, rooflights, and panels for the sun on the right arm.
- **True rooms behind all of the glass, at every level**: ceilings with lines of light, a warm row of offices, about 190 benches with bottles and flasks, a counter with microscopes along the front, scientists in white coats, and on the first floor of the right arm the woman who waves. The end of each row of offices is a picture of cells as tall as the room.
- **The street between them** under glass: a broad stair, six timber bridges, trees in tubs, round lamps, people.
- **Four silver towers** in shingles laid as lozenges, each with an open lit stair and a dark louvred cowl.
- **The roof restaurant** with its deck, bar, four parasols and guests.
- **The court**: pale slabs with darker ones set like the bands of a gel, the double helix (right-handed, two turns, 21 pairs, one groove wider) in its round pool with a soft reflection, the garden of remembering with its cherry, bench and eleven lights, the three who argue round a table, racks full of bicycles, benches, slim lamps.
- **Round it**: the street with a stretch of setts where people cross, meadow with ox-eye daisies, the avenue with red cycle tracks, planes, a ditch with reeds and a plain bus, paths and groves, the crescent pool, the hospital with the round end, the folded glass house, the long laboratory with four towers, the great hospital with its brick chimney, the car park house, twelve blocks of four forms, fields, railway masts, chalk hills with their clump.

Views: `door`, `microscope`, `helix`, `garden`, `restaurant`, `street`, `above`. An upright phone has its own `door`, `helix`, `garden`, `street` and `above`.

## Figures on the stand-in

| Level | Triangles | Limit asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,758 | 90,000 | 5.4 MB |
| Phone | 106,392 | 165,000 | 5.7 MB |
| Medium | 406,221 | 420,000 | 12.7 MB |
| High | 406,221 | 600,000 | 12.7 MB |
| Ultra | 406,401 | 600,000 | 12.7 MB |

Low and Medium are close to what was asked for. If the true land needs room, take `hedges` and `horizon` in `far.ts` first, then grass and daisies in `grounds.ts`. The heaviest place of all, this one among them, needs 5.9 KB of 8 for the page and 20.6 KB of 40 for the worker.

## What was run
`npm test` (3,168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task asks.

Seen in Chromium drawn in software: at Medium every view by dusk and most by day while it was built, and `--round` by dusk as it is now, and by day before the arrival camera moved back 7 m; at Low every view by dusk and by day; at High every view by dusk; at Ultra `door`, `helix`, `garden` and `street` by dusk; upright at 390x844 every view by dusk and by day; on its side at 844x390 `door`, `helix`, `microscope` and `garden`. Not every view was drawn again after the last small changes. `top-table` was drawn in the same studio to compare with. Gleneagles was not, and I had no photographs, only the brief.

## The twenty poorest things
First time:
1. Towers clad in what looked like stone blocks: now lozenges of metal.
2. From the arrival the towers were hidden behind the arms: the front pair stands further forward.
3. The pool was a white disc: dark water, with the front and the helix in it.
4. At Ultra the mirror broke into hard marbled pieces: the pool now uses the soft one at every level.
5. Black asphalt filled the foreground: setts, a pale way across, grass and daisies.
6. The rooms were all one cream: darker floors, timber, lit offices, the pictures of cells.
7. The bottles were confetti in sweet colours: mostly amber and clear now, and one tone from afar.
8. The waving hand was behind a fin of the glass, and the counter in front of her: both mended.
9. The campus windows flickered dot by dot: each window now has one light.
10. A bush, a bollard and a lamp post stood before the lens: gone or moved.

Second time:
1. The hospital and the folded glass house ran into each other: the second stands 42 m further off.
2. The neighbours were equal boxes: bars, courts, wings and stepped tops now.
3. The plant rooms on their roofs glowed like lanterns: dark.
4. The cherry was a heart: a broad crown on many boughs.
5. The street ended in a field: the map's street goes on from ours.
6. Lawns to the east were empty: paths, groves and patches of flowers.
7. Paths broke off where they met: they run into each other.
8. A thin line flickered on the crossing, where two floors lay almost at one height: one floor.
9. Turned by hand and near, the camera looked into a wall: a hand comes no nearer than 57 m.
10. Falling petals at Ultra were black specks: pale.

## To change in the shared files
- `frontend/world/sites.json`, the line with `"id": "fund-the-cure", "grade": "plot"`: the spot moves 220 m at 250, so `"lat": 52.1724, "lng": 0.1385` becomes `"lat": 52.17172, "lng": 0.13547`, and `"look": 0` becomes `"look": 331`. `"width": 80` stays. The lines `fund-the-cure-4`, `-5` and `-6` have the old spot too, and whoever draws the maps should say whether they move with it.
- `told.ts` and `dreams.json`: nothing. The name and the words are right. The colours of the town are in `making.ts`.

## To look at on the true land
- The plot is laid level at the height of the spot, from 120 m west to 110 m east and 112 m south, and finds the true land again over 60 m beyond that.
- **The street** lies 81.6 m before the middle, as the brief's sum gives it, and the avenue where the brief has it. See that both meet the map's own, at the edge of the near square (150 m and more) and at their corner.
- The houses of the map are left out in circles round the neighbours that we build. Look for some left standing half inside ours, and for holes.
- The hospital, the folded house and the chimney stand by the brief's bearings. The folded house was moved from 350 m at 355 to 392 m at 359, because it met the hospital: the true outlines decide.
- Whether the crescent pool is where ours is, and the railway's masts on its line.

## Not as the brief has it
- The arrival stands a little nearer and looks 331, not 322, so that both arms, all of the helix and the front towers are in it.
- The view of the street is from inside it.
- The ambulance, the mist over the fields, people who move and layered reflections at Ultra are not built. High and Ultra have hardly more shapes than Medium: they have finer shadows, soft corners and more lamps, and Ultra a few petals in the air.

## Others could use
`figures.ts` (people who sit, ride, wave, point or bend over something, in clothes of their own), `bicycle.ts`, `parts.ts` (`tube`, `rod`, and `apart` for glass and rooms that must throw no shadow), and the finishes `panes`, `campus`, `setts` and `shingles`.

## Not content with
- A hand that turns a near view such as `microscope` and then zooms is taken out to 57 m, because one limit serves all views.
- The reflection in the pool is worked out from the lit front and the two strands. Trees and people are not in it.
- People have no faces, which shows in `microscope` and `street`.
- By dusk the steel bands take the mauve of the sky.
- Nothing was timed on a graphics card. There is much clear glass, drawn over the rest: time it on a weak phone first.
