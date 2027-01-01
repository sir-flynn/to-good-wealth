# place-starbonne

Done on the stand-in land, in `frontend/src/world/places/built/starbonne/`. Nothing outside that folder was touched. No true land was seen, nothing was looked up, and Check was not started, as the task asks.

## What is there

- **The house**, as on the board and at its full size: three open glass floors, the planted roof with a small olive, the cedar frame that stands 5.7 m out with its line of light, the fire along its sill, three posts, glass rails, and furnished rooms behind real glass at every level. Behind it a stone and plaster back with a stair tower, a door and a court with a low car.
- **The water**: a pool without a rim at its far side, the wall it runs down, the basin, and a swimmer. The reflection of the front is worked out in the pool's own finish, so it is there at Low too.
- **The garden**: terrace and loungers, lawn and old olive, steps, three terraces with stone walls, lavender, agaves, rosemary, a row of cypresses, oaks, bougainvillea, path lamps.
- **Round it**: scrub, gum trees, fan palms, fourteen pale houses on the ridges, and below a city of lights with towers and a line of sea.
- **Light**: dusk, day 172, sun 9 degrees up. Some forty lamps are worked out corner by corner when the place is built (`bake.ts`), so they cost the card nothing and shine at Low as well.
- **Views**: door, balcony, corner, pool, above, city; door, corner, balcony, pool and city have their own for an upright phone.

## Figures, on the stand-in

| | Triangles | Limit there | Shapes |
| --- | --- | --- | --- |
| Low | 89,198 | 90,000 | 5.0 MB |
| Phone | 131,801 | 165,000 | 6.6 MB |
| Medium | 331,682 | 420,000 | 13.7 MB |
| High and Ultra | 331,682 | 600,000 | 13.7 MB |

The page needs 6.0 KB of 8, the worker 19.8 KB of 40, gzipped. `npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. The times of the studio mean nothing here, as the processor drew everything; nobody has timed it on a card.

## What was looked at

All views at Low, Medium and Ultra by dusk and by day; door, corner and pool at High; all views on an upright phone (390x844); door and city at 844x390; the whole round at Low and Medium. It was put beside `top-table` from the same studio. This was done in the studio alone: not in the game, so neither the keyboard, touch nor reduced motion was tried there. The place has no controls of its own, and its water, fire and lamps move by the clock that the page holds still.

## The twenty

First time: 1. hills bare as dunes; 2. garden walls like brick; 3. falling water in thick bright ropes; 4. a city nobody could see; 5. ragged palms; 6. a blank back wall; 7. rooms flat and burnt out; 8. a balcony view without its fire; 9. shrubs before the pool view; 10. gum trees like blocks. All mended.

Second time: 1. cypresses with waists; 2. the phone's balcony view stood behind the glass; 3. palm leaves before the lens when turned; 4. the camera came into the end of the house; 5. by day the city lay in stripes (better, not gone); 6. dark stains on the hill; 7. the reflection ended like a cut sheet of paper; 8. the phone's city view looked at the roof; 9. an empty upper floor; 10. bare slopes between the garden and the city. All mended but the fifth.

## What is to change in the shared files

- `frontend/world/sites.json`, `starbonne`: `"look": 330` in place of `180`. `"width": 60` stays, and so does the spot.
- `plain/told.ts`, `toldOf`, for homes: it says "Only the land and its picture from the air are real." Here the neighbours, the city and its lights are invented as well. Suggested: "An invented house in this part of the country. The land and its picture from the air are real; all that is built on it, near and far, is made up."
- `dreams.json`: nothing.

## To be looked at on the true land

- The ground is ours for 33 m to either side, 36 m behind and 46 m in front, and blends into the true one over the next 30 m. See that no bank or ditch lies there.
- `above` stands outside that, so its height follows the true slope.
- The city, its towers and the sea are laid over the land from 620 m out to 11.5 km. Where the true land is hilly there, or has a sea of its own, take out `sea` or move `NEAR` in `far.ts`.
- The drive, the houses on the ridges and the scrub stand on `at(u, v)`. See that no house hangs on too steep a slope.
- **Low has only 800 triangles to spare on the stand-in.** If the true land is much heavier, take it from `count` in `wild.ts` first.

## Where it differs from the brief

- A hand turns 92 degrees to either side, not all round, since the hill stands behind the house; and it comes no nearer than 24 m, not 14. Nearer than that it stood in a post or a room at the ends.
- At Low the rooms are real, as they cost little. The fire has three sheets and small ones across them.
- The water moves at Low too. High and Ultra have no more leaves or battens than Medium, and nothing is mirrored by drawing it twice: the pool shows the house and the sky, but not the trees.
- The battens are drawn and not cut: they have no true depth close to.

## What I am not content with

- By day the far city is still a pale, faintly striped plain.
- The hill by day is smooth between its shrubs.
- From the balcony the fire is nearly white at its foot.
- The front lies in shade by day, as the sun stands, and is much duller than at dusk.
- The phone's city view is mostly bare slope.
- The gum trees are birches of the kit in other colours.

## Of use to others

`bake.ts` lights any house by its own lamps for nothing on the card. The fan palm (`wild.ts`), the agave and the even cypress (`garden.ts`) would suit other warm places.
