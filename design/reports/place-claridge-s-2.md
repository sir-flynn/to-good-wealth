# place-claridge-s-2: Claridge's, the second round

Branch `claude/place-claridge-s-2`, from `claude/place-claridge-s`. Everything is in `frontend/src/world/places/built/claridge-s/`, and nothing outside it was touched. All of it was seen on the stand-in land only, drawn in software.

## The judge's notes
1. **Orange brick at dusk.** Mended. Brick, slates and leads take only part of the low sun's orange, and brick has paler and darker patches and runs of soot that show from across a street, so chimneys are no longer one flat colour. The sun's shadows have softer edges.
2. **The tower in the middle of the arrival.** Mended, as far as the street allows. The camera stands a little further into the crossing and looks along Brook Street: the front with the gable, flags and awnings has the middle, and the tower stands right of it, about two thirds across. Turned any further, the house on the left would fill the picture. The pipe moved from the middle of the sheer side to its edge.
3. **Entrance and awnings dim.** Mended. Small lamps under each awning, light from them on the brick and the pavement, a lantern on either side of the door, a stronger glow before it, and nearly half the upper windows lit in place of a third. From the crossing the entrance is still small: it is over 40 m off.
4. **The plain gable.** Built anew: shoulders, two scrolls with rolled ends, a step, a small pediment, bands of stone, a pair of windows and a round one, and a small roof behind it.
5. **The veil under the iron.** Lighter, so that the brick shows. The rails stay drawn from afar, so that it still reads as iron.
6. **The flat grey band beyond the town.** Thicker haze in the colour of the sky's edge, and plain terraces with a few steeples from 690 to 2100 m, which fade into it.
7. **High and Ultra.** The balconies within 38 m of the corner and the railings before them are made bar by bar, with true scrolls. The balconies now keep the small lamps' light off the wall above them, with a soft edge, at every level.

## The ten poorest things that were left
1. The new arrival let a hand turn the camera into the tower. It now turns about a spot before the tower, 74 degrees either way instead of 88, and comes no nearer than 16 m.
2. Flags were edge on from before the door. Their poles fan out.
3. The shapes of chairs in lit windows had grainy edges. Steady.
4. Neighbours' roofs had sides of sloping brick. Slate.
5. The flat roofs in front in `roofs` were bare. Skylights and heads of stairs, from Medium up.
6. A neighbour's balcony showed as a grey wedge in the sky beside the arrival. It has ends and rails.
7. Doors opposite stood between square slabs. Round columns, from Medium up.
8. The town far off glowed as orange as the brick did. Calmer.
9. An upright phone saw mostly road in `front` and `side`. Both have a view of their own, and its arrival shows the gable, the awnings and the whole tower.
10. Lamps poked through the awnings that I had just hung them under. Lower.

## Figures, on the stand-in

| | Triangles | Limit asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,837 | 90,000 | 8.7 MB |
| Phone | 96,523 | 165,000 | 8.9 MB |
| Medium | 255,353 | 420,000 | 17.6 MB |
| High, Ultra | 404,745 | 600,000 | 18.8 MB |

Low has no room left. If something has to go there, take `own far town` first, then the rows beyond 60 m. No speed was measured, as there was no graphics card; the softer shadows cost no more samples than before.

`npm test` (3168 passed, 5 skipped, none of them by this work), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task asks.

## What was looked at after the last change
All six views at dusk at Low, Medium, High, Ultra, on a phone upright (390x844) and on its side (844x390); all six by day at High; `--round` at dusk at Medium. Most were looked at on sheets of small pictures, and the arrival, the entrance and the wing also at full size during the work. The browser was the Chromium that this machine had, not the one that the repository's Playwright asks for.

## To change in the shared files
As in the first report: in `sites.json`, `"look": 270` becomes `"look": 118`. Nothing new.

## To look at on the true land
- `city` in `far.ts` stands from 690 m outwards on whatever ground is there. If the map has houses as far out as that, the two will stand in each other: move `FROM` outwards.
- The haze is far thicker than elsewhere (26). See that it does not swallow the true town between 300 and 700 m.
- All that the first report lists still holds.

## Not good enough yet
- Turned to the left, the camera still climbs over the houses opposite, and plain roofs fill the lower half of the picture.
- The house on the left takes the left quarter of the arrival.
- Mirrored lights on the cabs and people in the lobby, which the brief has for Ultra, are not built, and the wet street still shows no cabs or lamps.
- I had no photographs: the gable is drawn from the judge's note and the brief, not from the true one. Somebody who has them should compare.
