# place-vegas-modest

Done on the stand-in land, in `frontend/src/world/places/built/vegas-modest/`. Nothing outside that folder was touched but this report. The house is our own model from the board at its full size; nothing about any real house was looked up. No true land was seen, and Check was not started, as the task asks.

## What is there

- **The house**: the concrete band, bent at its fold, with board marks and tie holes, cedar under its floor and its roof, and glass from end to end on both long sides, so that the sky and the lights of the plain stand in its rooms. Three walls of split stone, one of which goes right through the band, one slim post, glass rooms on a stone floor below, and the black bronze box on the roof. Furnished rooms at every level: the walls of lime stop short of the ceiling and of each other.
- **The water**: a dark pool in a bronze rim that runs in under the band and spills over its front, three pads across it, and the stair down to it. From Low to High the finish of the pool works out the front of the house by itself; at Ultra it is the kit's true mirror.
- **The garden**: eighteen ribbed golden barrels in three rows, agaves, ocotillo, palo verde, tall yucca, angular boulders, a path of pads with low lamps, the terrace with four loungers, two cups and somebody on a lounger, and the carport with a low sand-coloured car.
- **The slope**: scrub to 420 m, stones in families, ledges of rock, dry runnels, and the film crew with camera, soft box and plain van, who film the sunset.
- **Far**: a plain with a net of lights, a knot of tall slabs, three ranges, and the sun over them.
- **Light**: dusk, day 172, sun 9 degrees up, almost straight behind the house. Its lamps are worked out corner by corner when the place is built (`bake.ts`), so they shine at Low too. At Low, which draws no shadows, the ground works out the long shadow of the house and the carport by itself.
- **Views**: door, water, bed, suite, terrace, above; door, suite and bed have their own for an upright phone.

## Figures, on the stand-in

| | Triangles | Limit there | Shapes |
| --- | --- | --- | --- |
| Low | 87,814 | 90,000 | 6.1 MB |
| Phone | 164,015 | 165,000 | 7.6 MB |
| Medium | 398,404 | 420,000 | 14.4 MB |
| High and Ultra | 443,583 | 600,000 | 14.7 MB |

The page needs 7.0 KB of 8, the worker 18.8 KB of 40, gzipped. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Everything was drawn by the processor: **how fast it is on a graphics card is not known.**

## What was looked at

All views at Low, Medium, High and Ultra by dusk; by day all views at Medium and High, and some at Low, Ultra and on a phone. On a phone all views at 390x844 and at 844x390. The whole round, far and near, at Medium by dusk and at Low by day. After the last change, which was only the finish of a face, the door and the terrace were drawn again at Low and on a phone, and four views at Medium. It was put beside `top-table` from the same studio; Gleneagles itself was not drawn. It was not tried in the game, so neither the keyboard, touch nor reduced motion was tried there.

## The twenty

First time: 1. the pool was a pale sheet that showed nothing; 2. the sun washed out half the sky; 3. ground and rocks as red as another country's; 4. the slope was bare; 5. boulders like dough; 6. mountains in upright stripes; 7. the towers stood hidden behind the house; 8. the phone saw mostly sand; 9. the view from the roof was half a black wall; 10. at Low there were no long shadows and the black gravel was cream. All mended.

Second time: 1. a hand came so near that it stood on the roof or against a wall; 2. an ocotillo stood before the view over the bed; 3. the film crew hid behind a tree; 4. by day the pool showed hard black and white shapes; 5. the plain was a grey slab by day; 6. rock ledges like caterpillars; 7. one saw where the fine ground ends; 8. ripples at Ultra broke the mirror into blots; 9. the lamps at the feet of the stone walls were lost at Low; 10. the face and hands of whoever lounges were black. All mended, but the ledges (better, not gone).

## What is to change in the shared files

- `frontend/world/sites.json`, `vegas-modest`: nothing. `"look": 300`, `"width": 60` and the spot stay.
- `plain/told.ts`, `toldOf`, for homes: it says "Only the land and its picture from the air are real." Here the city, its lights, the towers and the far ranges are made up as well. Suggested, in the words that the report on Starbonne has too: "An invented house in this part of the country. The land and its picture from the air are real; all that is built on it, near and far, is made up."
- `dreams.json`: nothing.

## To be looked at on the true land

- The ground is ours for 32 m to either side of the middle, 30 m behind and 52 m in front, and blends into the true one over the next 38 m. See that no bank lies there, and that the camera at `door` still looks over the falling ground.
- The city is laid over the land from 1.7 to 14.3 km behind the house and its lamps stand on `at(u, v)`. Where the true land is hilly there, move `NEAR` in `far.ts`.
- The ranges stand 15 to 19 km off, as the ground of the pack ends before them. If the true ones show, take out `mountains` in `far.ts`.
- The sun's disc is set by hand, 8 degrees to the left and 9 up (`SUN` in `far.ts`). It should stand in the middle of the glow in the sky, as it does in the studio.
- `look.land.base` in `making.ts` should agree with the picture from the air.
- **Low has 2,200 triangles to spare under the 90,000 and a phone 1,000 under the 165,000.** If the true land is much heavier, take it from the far scrub (`rows` in `wild.ts`) first.

## Where it differs from the brief

- `door` stands 37.5 m off and nearly straight before the house, not to its left. From the brief's spot the towers were hidden behind the house; the lens is 41 degrees.
- The towers stand some 6 degrees further to the right than the brief says, for the same reason.
- The stair has fourteen treads and not nine: with nine each step would be 36 cm high.
- A hand comes no nearer than 29 m, not 13. Nearer than that it stood in the ends of the house or on its roof. The other views stand close instead.
- The view from the suite is from inside it, over the bed.
- There is no shimmer over the plain at Ultra, and no more spines or gravel there than at High.

## What I am not content with

- From Low to High the pool is right from the door, but close to, in `water`, its picture is simple: no furniture, no lamps, and soft shapes where stone and boards meet.
- The edges of the band are not rimmed with fire; the sun only makes it dark against the sky.
- The ledges of rock look like heaps of loaves from the air.
- Both ends of the band are large blank walls when one turns to them.
- By day the front lies in shade, as the sun stands.

## Of use to others

`bake.ts` comes from the place Starbonne and `shapes.ts`, the creosote and the tufts from Invisible House; each is a copy, as those branches are not in the base. New here are the barrel cactus, agave, ocotillo, palo verde and yucca in `plants.ts`, which would suit other dry places, and the finish `ranges` for mountains beyond the end of the pack.
