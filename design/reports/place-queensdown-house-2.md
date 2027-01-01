# place-queensdown-house-2

The second round on Queensdown House, after the judge's eight notes. Only `frontend/src/world/places/built/queensdown-house/` was touched, and this report. House and land are still made up: nothing was looked up. The string, the roof, the bays and the composition of the arrival are as they were.

## The notes, one by one
1. **Seven on a May morning.** The sun is lower (14 degrees), golden, and from the right hand of whoever arrives. Long blue shadows of clump, trees, house and hedges; mist in three hollows behind the house, one beyond another; dew on the turf; breath and flying sand in a warmer light. The sun stands beside the horses and not behind them, so they are lit from the side.
2. **The downs.** Twelve long ridges with combes and a steep side, ten beech hangers on them, a flock with lambs under the clump and two farther off, a chalk track that goes up over the hill, anthills, cowslips. Thorns stand in groups, and only where the land climbs more than 15 in 100.
3. **The windows.** Curtains, lamps, pictures, a jug of flowers on some sills, sky in some panes, somebody at the upstairs window left of the balcony, and the window right of it wide open. The render has soft runs under the sills and green at its foot. An old wistaria goes along the front between the floors, and roses climb at the corners, over the sun room and round the front door.
4. **The garden.** Borders in flower along the terrace and two sides of the lawn, a path of old brick, tubs at the doors, nine apple trees in blossom with a swing and hives, a walled kitchen garden with a glasshouse, lilac and pears.
5. **`drive`.** A gravel forecourt with the trainer's car, clipped yews, a mounting block, boots at the door, the door open on a lit hall with its stairs, and a stable block with a clock that says seven. The view stands elsewhere now, so that all of it is seen. From there the sun is behind the house, and the front is in shade.
6. **`glass`.** Light on the sill and the seat, cushions, a newspaper that nobody can read, field glasses, a mug that steams, and the grey in the middle pane. The lens is longer (15.5 degrees). Two horses are seen whole, and the yew hides the third to its rider.
7. **The turf in front.** Each blade is drawn in the turf near the lens, and over it stand tufts, seed heads, buttercups and cowslips in drifts.
8. **Less movement.** Done here for those whose system asks for it; see below for the game's own setting.

## Less movement: what is left, in shared code
- `shown.ts` asks the browser (`prefers-reduced-motion`). If it says so, the clock of horses, shadows, sand, grass, mist, steam and smoke stands still, with the grey in the picture. `still.test.ts` holds it to that, and it was seen in a browser: two pictures half a second apart differ only in the far woods, which `thin.ts` thins out while a camera moves.
- The game's own setting, `reducedMotion` in `src/settings/store.ts`, cannot be read from a place's folder. Today it does no harm, as `wayFor` in `src/scene/world/allowed.ts` then shows pictures and nobody flies.
- If such players are ever to fly: in `src/world/journey/journey.ts`, `step()`, the line `this.seconds += step` has to be left out for them, and `private seconds = 0` has to begin at `11.5654`, or the string is not in the picture. `World.tsx` makes the journey, so it can hand the setting over in `Needs`. That would still the water and flags of every place as well, and the lines about it in this `shown.ts` could go.

## Figures, on the stand-in land
| Level | Triangles | The task's limit | Shapes |
| --- | --- | --- | --- |
| Low | 89,659 | 90,000 | 3.3 MB |
| Phone | 164,154 | 165,000 | 3.8 MB |
| Medium | 406,034 | 420,000 | 7.0 MB |
| High | 554,998 | 560,000, as the judge says | 7.3 MB |
| Ultra | 554,998 | 600,000 | 7.3 MB |

The heaviest place in the build adds 7.8 KB to the page (of 8.0) and 29.6 KB to the worker (of 40). There is no graphics card here, so **no time was taken**. The turf's shader is dearer than it was: please time `rail` and the upright `door`.

Passed on the last code: `npm test` (3,170 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest`, `npm run budget`. Check was not started, as the task says. No Go was touched or tested.

## How it was looked at
In the studio, drawn in software. After the last change: all six views at Low, Medium, High and Ultra, on a phone both ways (390x844 and 844x390), and at Medium by day; `--round` at High, at Low and on a phone. The studio needed a small wrapper outside the repository, as the Chromium here is not the one that Playwright asks for. Neither `top-table` nor Gleneagles was drawn beside it in this round. Long names and the keyboard belong to the page round the place and were not tried.

## The ten poorest things that were left, and mended
1. Trees in the hangers were blobs through the long lens of `glass`. 2. The brick path was one flat red band. 3. All the borders were the same violet. 4. Yews stood before the open front door. 5. The kitchen garden's wall was bare. 6. The stables had blank gables. 7. Cushions and mug were boxes. 8. No smoke from any chimney. 9. On a phone the lower half of the arrival was empty. 10. The turf sank under the land left of the lawn, in a flat green patch.

## To change in the shared files
As in the first report: in `frontend/world/sites.json`, `"width": 60` becomes `"width": 70`. Nothing else.

## To look at on the true land
- **The ridges are ours out to 1,500 m, and the given land comes back by 2,700 m.** In the first round that was 150 m and 300 m. Everything on the map within 1,500 m is left out (it was 460 m). If more of the true land is to be seen, the figures are `OURS` and `GIVEN` in `land.ts` and `within` in `making.ts`; hangers, mist and tracks then need another look, for they are laid out for these ridges.
- See whether a step or a bank shows between 1,500 and 2,700 m.
- **Low has 341 triangles to spare and a phone 846**, and the pack's ground is heavier. Take the far hangers first, then the sheep.

## Not content with
- At Low the apple trees are ragged, but for the two nearest to a camera that is turned; the beds are thin there, and show their soil.
- Far trees are still plain crowns below High.
- The house is in shade from the drive at this hour.
- Close to, people are simple, and whoever is at the window has no face.
- High and Ultra differ only in their shadows and lamps.

## Of use to others
`borders.ts` (`posy`: tulips, lupins, alliums and others as small shapes), `climbers.ts` (what climbs along a line on a wall), `stains` and `bladeAt` in `finishes.ts`.
