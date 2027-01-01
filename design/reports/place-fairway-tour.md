# fairway-tour: the last green of the Old Course, built by hand

Branch `claude/place-fairway-tour`, from `origin/life/places`. All of it is in `frontend/src/world/places/built/fairway-tour/`. It was drawn on the stand-in land only, in software, never on the true
land and never on a graphics card.

## What is there
- **The clubhouse**: four fronts with built windows, the bow of seven lights with flower boxes, the covered balcony on iron columns, the great gable with its half moon, the clock at a quarter to
  eight, two glazed lanterns, the porch, seven stacks. Terrace, benches, lamps and steps down the bank.
- **The links**: a sheet of turf of our own, folded all over, with crests of straw and hollows of green. Its finish works out the greens, collars, mowing lines, tee and road from where a spot lies, so
  their edges are sharp from any distance. Low dunes to the north, marram, rails with crossed laths.
- **The bridge and the burn**: single stones, arch, worn flags, and the scorecard face down under its pencil. The burn is cut into the turf between stone walls.
- **Round it**: the red building with its domed turrets, sixteen houses along the lane with bays and shops, villas on the cliff road, museum, obelisk, bandstand, hotel, castle, cathedral, two spires,
  and hills over the bay.
- **People**: the player and three friends, a caddie with a bag on its legs, 45 lookers-on (12 at Low and on a phone), two dogs.
- **Light**: 15 July, sun 14 degrees high, behind whoever arrives.
- **Views**: `door`, `front`, `bridge`, `near`, `terrace`, `beach`, `corner`, `above`. The first six have one of their own for an upright phone.

## Figures, on the stand-in

| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 84,833 | 90,000 | 6.7 MB |
| Phone | 116,634 | 165,000 | 7.2 MB |
| Medium | 346,043 | 420,000 | 13.8 MB |
| High and Ultra | 346,043 | 600,000 | 13.8 MB |

Of any one place, gzipped: 3.4 KB for the page, 21.6 KB for the worker. `npm test` (3168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not
started, as the task says. No Go was touched. No times were measured: without a card they mean nothing. The turf's shader fills half of most pictures, so time that first, at Low above all.

## What was looked at
The arrival at all five levels; all views at Medium by dusk, at Low by day, and on an upright phone; `door` at 844x390; `--round` at Medium by dusk, near and far; six close looks at the sides and backs
that no view shows. `top-table` from the same studio was laid beside it, at Medium and Low. To my eye the arrival stands beside it. Not compared with Gleneagles, which the studio cannot draw without
maps, nor with photographs: proportions come from the brief. The game itself was not run. The place adds nothing to the page's panels, so long names, keyboard and reduced motion were not tried.

## The twenty poorest things, all mended
First round:
1. The ground was flat to the eye. Folds are higher, and coloured by height.
2. The camera behind the bridge was lifted over it by the kit, and the bridge was out of the picture.
3. The burn was bright blue and hidden. It is dark, and seen.
4. The burn's walls were regular orange bricks. Field stones now.
5. The map's ground came through the turf at the foot of the bank and by the lane.
6. The bow had curtains and blinds. It has great panes that hold the sky.
7. The foreground was a blur. Short blades stand in it, from a phone up.
8. Villas had blank ends and stood in bare grass. Windows, walls, hedges, and more villas.
9. The flag was cut by the edge of the picture, and then stood before the lens when turned by hand.
10. Phone views showed grass and sky. Six have cameras of their own.

Second round:
1. Sunlight came in at the bow and out at the back, in stripes over the road. The houses are solid within.
2. Half the slopes of the corner roofs were inside out.
3. A seam was open in the north wall.
4. Shoulders were pointed and hems jagged.
5. The turf was blotched like camouflage from near by.
6. The steps to the tee were buried in the bank.
7. Shop windows had sashes and curtains.
8. Backs of the row were blank.
9. The turf ended at the lane in an open edge. It has a stone edging.
10. There was nothing over the bay. Hills.

## Where it leaves the brief
- The arrival's lens is 36 degrees, not 40, so that the clubhouse is larger. The red building's far turret is then cut by the edge.
- **The bridge runs along 118 degrees.** The brief does not say, and it was chosen so that the arch shows from behind. `BRIDGE.way` in `measures.ts` turns bridge and burn together.
- The flag of Scotland by the porch is ours. It is not in the brief.
- Left out: the kit has one hour for a place, so there is no second mood at ten o'clock. Windows mirror the sky and not the course. High and Ultra have no more shapes than Medium.

## To change in the shared files
- `frontend/world/sites.json`, `fairway-tour`: `"look": 225` becomes `"look": 80`, and `"width": 60` becomes `"width": 75`. The spot does not move.
- `told.ts` and `dreams.json`: nothing.

## To look at on the true land
- **The turf is laid over the map's land**, from u -420 to -16.6 and v -108 to 77 (112 beyond the last house), and the land below it is let down by 0.35 to 2.9. See that none of it comes through, and that the
  sheet's ragged edges in the north and west lie on the ground.
- Within 46 m of the terrace the course is held at least 1.8 below it, so that there is a bank.
- The bridge's direction and the burn's course; where the burn goes on beyond the turf, at v -62 and 112.
- `clears` takes out all of the map from u -425 to 112 and v -64 to 103. North of v -64 it is kept, and the dunes are laid over whatever streets are there.
- The lane, the street and the service road are straight lines and arcs from the brief's distances. See where they meet the map's.
- Spires stand at u -44, v 236 and u -196, v 205, which is a guess within the brief's directions. The map may have both churches. The same for the hills, which are ours and 15 km off.
- Castle, cathedral and hotel stand where the brief has them, on whatever the land is there.
- Cameras over the turf are written from the land below it: about 0.35 too high by the green, and 2.45 by the burn.
- Low has 5,000 left. If something has to go, take marram first, then villas.

## For others
`core` in `masonry.ts` (shade within a house with real windows), `Body` in `people.ts` (figures from tubes and balls, with poses), `row` in `street.ts` (a Scottish street), `fieldstone`, `worn`, `burn`
and `plate` in `glass.ts`, and the way `links.ts` lays a finer ground over the map's. The studio needs the browser that Playwright's version names; another was installed here, and was pointed to from
outside the repository.

An earlier commit on this branch had the stand-in shore and the streets as lists of points, which the guard refused. They were invented here and not read from a map, and are curves now.

## What I am not content with
- From very near, people are still dolls without faces.
- On small screens the turf close to the lens is soft.
- The green slope east of the clubhouse is bare, and from above the villas there look scattered.
- The hotel is a plain block, and it is seen against the light.
- The stones of the bridge are more even than the true ones.
