# place-grandvenor-house

The house of the board at its full size, in invented grounds: `frontend/src/world/places/built/grandvenor-house/`. Nothing outside that folder was touched, and no real house was looked up.

## What is there
- **The house:** brick with a white-edged gable and round window, four brick pillars, banded corners, wings set back, a parapet with twelve stone balls, two chimneys, a lead roof and a glass dome. The curved porch stands on paired columns, one door leaf open into a hall. Behind: three bows with balconies, a smaller gable and a terrace.
- **Finishes of its own:** bricks that melt into one colour far off, and windows with a room behind each, which shifts as one moves.
- **The gate** opens as somebody comes: its leaves swing by how far off the lens is (shut beyond 230 m, open within 125 m), so it needs no clock.
- **Scots pines**, which the kit lacks, in three forms; birch, oak, holly and rhododendron; a far wood that closes the gaps.
- Forecourt, drive, lane, clipped box, beds, back lawn with borders and urn, three far roofs, the couple, an estate car, a gardener (High and Ultra), and the reader with book, lamp and dog.
- **Air:** the sun behind the stems and mist between them; smoke at High and Ultra; shafts of light at Ultra.

## Figures, on the stand-in land
| Level | Triangles | The task's limit | Shapes |
| --- | --- | --- | --- |
| Low | 87,681 | 90,000 | 4.2 MB |
| Phone | 133,169 | 165,000 | 4.6 MB |
| Medium | 412,934 | 420,000 | 7.4 MB |
| High | 413,768 | 600,000 | 7.4 MB |
| Ultra | 413,780 | 600,000 | 7.4 MB |

The heaviest place in the build, whichever it is, adds 4.1 KB to the page and 19.8 KB to the worker, gzipped. No times on a graphics card were taken. Passed: `npm test` (3,168, 5 skipped), `typecheck`, `world:guard`, the build and `budget`. Check was not started, as the task says. No Go was touched or tested.

## What was looked at
The studio, drawn in software. All five views at every level at dusk; by day all five at Medium and the door at every level. Turned all the way round, far and near, at Low (dusk), Medium (day) and High (both). Phone at 390x844 (all views) and 844x390 (all but `above`). Some of these were drawn before the last small changes; after them came the door at every level and all views at High and Ultra. Put beside `top-table` at the beginning and at the end; Gleneagles itself was not drawn. The game's own page, its keyboard and reduced motion were not tried: those belong to shared code.

## Twenty things that were poor, and were mended
Found over many passes, not in two sittings of ten.
1. Bricks shimmered and were too orange: a finish of their own.
2. Windows were flat: rooms behind them.
3. Lit windows were nearly white: warmer.
4. Pine crowns were solid lumps: loose, flat clouds.
5. Pine stems were too thick and too orange.
6. The floor of the wood was brown: moss and fern.
7. One saw out of the wood between its stems: bushes and a far wood.
8. The far wood stood as black boards from above and close by: it fades there.
9. At Low, lawns were brown: greener paint and a sheet of evening shade.
10. That sheet coloured the drive, then swallowed the feet of chair and dog.
11. Bright slivers stood at the ends of the corner bands.
12. The joints of the setts left gaps where the drive meets the court.
13. The car had no tyre treads, underside or bumpers.
14. The dog was a row of lumps: one smooth body.
15. Columns and balls had stone joints across them.
16. The roof of the gable burnt white by day.
17. Birches and oaks filled the lens when turned by hand.
18. Birch crowns hung without stems at Low: pines stand there instead.
19. Flowers stood before the lens in the view under the pines.
20. The drive left a dark arc in the lane, seen from above.

## To change in the shared files
- `world/sites.json`: nothing. `look` 315 and `width` 60 are right.
- `told.ts`: nothing has to change. `ours: 'manor'` is no longer used once this folder is there.
- `dreams.json`: nothing. The words fit what is built.

## Different from the brief
- The door view stands at the gate (u 9.4, v 54), not at bearing 118°, so that both piers frame the whole house. `above` looks from the front.
- The sun stands at 293.5° and 10.6°, so that it shows beside the house. It is given as a direction, so no latitude is needed.
- One pine stands on the front lawn. The far houses are at about 190 m.
- A hand comes no nearer than 27 m and goes no farther than 260 m (the brief had 11 to 450): nearer, the lens met a wing; farther, the edge of the painted ground shows.
- No gravel stones were built at Ultra.

## To look at on the true land
- Medium is only 7,000 triangles under the stand-in's limit. If room is needed, take the groves between 50 and 150 m in `wood.ts` first.
- The ground is made level for 20 m to each side, from the end of the back lawn to v 19, and runs out over 30 m. See that no bank shows, and that gate, wall and lane follow the slope.
- The lane ends at the edge of the painted square (u -90 to 90): see `above` and the farthest zoom.
- All of the map within 460 m is cleared, trees too. The colour of our wood floor has to meet the map's.
- The evening sheet at Low lies 5 cm over the lawn: look for patches where the ground is uneven.

## Not content with
- At Low the distant pines are sparse, and the far wood shows as smooth humps.
- The couple are the kit's figures, and plain from close by in the porch view.
- The front is in shade by day in the studio, whose sun stands elsewhere than the brief's.
- The lamps on the piers burn nearly white; they are the kit's.

## Of use to others
`pine.ts` (Scots pine), `sashes` and `bricks` in `glow.ts`, `estate.ts` (estate car), and `facing`, `lump` and `limb` in `draw.ts`.
