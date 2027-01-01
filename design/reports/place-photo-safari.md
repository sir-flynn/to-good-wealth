# The photo safari: a camp in the Serengeti

Branch `claude/place-photo-safari`, from `life/places`. Everything is in `frontend/src/world/places/built/photo-safari/`. Nothing outside that folder is touched, but for this report. It was seen only on the stand-in land.

## What is there

- **The thorn** (`thorn.ts`): 11 high, 17 across, seven limbs that fan out, thin broken plates of leaf with the sun in their edges, and a level bough.
- **The leopard** (`leopard.ts`): on the bough, rosettes on the body and whole spots on head and legs, a foreleg, a hind leg and the tail hanging, its head turned to the car's side.
- **The car and six friends** (`car.ts`, `friends.ts`): three rows, each higher, one long pale lens, one who points, one who looks the wrong way. No badge.
- **The camp** (`camp.ts`): the tent on its deck under a second roof, with a made bed, lamps, rug, trunk and washstand; the fire with its chairs and mugs; three smaller tents; three canvas roofs far off where the map has huts.
- **Animals** (`animals.ts`): four elephants at the water with dust behind them, two giraffes (one at Low), four egrets, impala, files of zebra and wildebeest.
- **Land** (`kopje.ts`, `plain.ts`, `grass.ts`, `ground.ts`): the kopje with its fig and candelabra, three more on the skyline, the waterhole, flat-topped thorns that all have a stem, scrub, a fever tree and a sausage tree, termite hills, wheel tracks, long grass that bends in the wind, and a tower of cloud in the south-west.
- **Views**: `door`, `leopard`, `friends`, `camp`, `bed`, `water`, `kopje`, `rocks`. Upright phones have their own `door`, `leopard`, `friends`, `camp`, `water`.

## Figures, on the stand-in

| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,758 | 90,000 | 3.0 MB |
| Phone | 162,712 | 165,000 | 3.9 MB |
| Medium | 419,113 | 420,000 | 9.7 MB |
| High | 490,349 | 600,000 | 10.6 MB |
| Ultra | 491,854 | 600,000 | 10.6 MB |

The page fetches at most 4.8 KB for a place (of 8) and the worker 21.0 KB (of 40); these are the largest of all places built, as `npm run budget` tells them. No time on a graphics card was measured: there is none here.

`npm test` (3168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

## How it was looked at

In the studio, drawn in software. At 1366x768: all eight views at Low and Medium at dusk, seven of them at Medium by day too (not `rocks` beside `door` and `kopje` after the last changes), and `door`, `leopard`, `friends`, `water` at High and Ultra. At 390x844: all eight on a phone. At 844x390: `door`, `leopard`, `camp`, `water`. `--round` at Medium early on and at Low at the end.

The installed Chromium was another version than the project's Playwright asks for, so the studio was started through a small wrapper kept out of the repository. Long names, the keyboard and reduced motion were not tried: they belong to the page round the place, which is unchanged.

Gleneagles could not be drawn, as the studio needs its maps, so only `top-table` was there to compare with. That was done by looking at its Medium sheet once at the start, and not picture by picture after each round.

## Where it departs from the brief

Seen through the brief's camera one thing hid another. All in `measures.ts`:

- The bough points to 152 and not 80, which was straight at the camera and showed the leopard end on.
- The car is 19 at 213, nose to 318 (was 20 at 225, 330). The tent is 20.5 at 293, opening to 118 (was 20 at 305, 130). The fire is 10.5 at 283.
- The waterhole is 50 at 271 and the elephants stand at its far rim, about 68 at 274 (was 45 at 285, and 110 at 290): they were behind the tent. Giraffes 112 at 241 (was 160 at 240).
- The sausage tree stands 84 from the door at 204 and not by the water, where its round crown spoilt the skyline.
- The door is 9.5 east and 2.4 south, eye 2.1, lens 48.
- Trees within 430 m are ours and not the survey's: at Low the kit's `acacia` has no stem far off, and floats.

## The twenty poorest things

First round, all mended but where said:
1. The leopard was seen end on, and hidden by leaves. 2. Its eyes were sunk in its skull and its mouth looked like teeth. 3. Bark shone like metal. 4. The scrub was dark green balls. 5. The car was cut off at the edge, and its bonnet and wings faced inwards. 6. Blades and seed heads close to the lens were large flat diamonds. 7. The water was a white sheet: mirrored at Ultra, a finish of its own below that, still pale. 8. The tent was bare inside, with dark gaps over the flaps. 9. Elephants looked like brickwork. 10. At Low the whole crown glowed yellow, as no shadow holds the sun back.

Second round:
11. The view from the kopje did not show the kopje. 12. Its boulders were peach-coloured with a star on top. 13. Grass round it was coarse shards. 14. The first cloud was streaks, the second a mushroom. 15. Crowns were as light beneath as above. 16. The leopard's paws were pale stumps. 17. Tent pegs hung in the air. 18. The grass ended in a hard ring. 19. On an upright phone the leopard's head and the car were cut off: better, but at the phone's `door` the back of the car still is. 20. The foreground of `rocks` was bare on a phone: a little grass now, still thin.

## To change in the shared files

- `frontend/world/sites.json`, `photo-safari`: `"look": 90` becomes `"look": 265`. `width` stays 30. The position stays.
- `told.ts` and `dreams.json`: nothing has to change. The dream's own pin is 4.6 km from here; the brief calls that harmless.

## What others could use

- `Clay.ts`: limbs, balls, turned things and skins that are lit smoothly, with shared points. The kit has no round or bent shapes.
- `through()` in `finishes.ts`: low sun that shines through leaves, grass and canvas.
- `light/corners.ts` leaves out only finishes of certain names, so our leaves, grass, dust, flames and cloud borrow names from its list (`LOOSE` in `measures.ts`). A mark on the finish itself would be cleaner.
- The kit's `acacia` needs a stem in its plainest shape.

## To look at on the true land

- The hills in the west: where they meet the bough and the leopard from `door`. The ones in the studio are two smooth humps.
- Whether the waterhole lies level: it is dug 0.5 into the ground at its middle, on a grid of 4.5 m out to 63 m.
- The tent is levelled out to 7 m, and the three small ones are not: a slope may show under their decks.
- The `kopje` view stands at a height over the ground under it, which rises there.
- The colour of the plain beyond our grass against the maps, and the triangles: Low has 30,000 to spare for the pack, the phone 37,000, Medium 81,000.
- The three far roofs, and that the map's huts are gone.

## What I am not content with

- From `door` the leopard is small, about fifty dots long on a laptop. It is where the eye goes, but it needs its own view to be enjoyed.
- Beyond our grass the plain is one plain colour on the stand-in.
- At Low and on a phone the grass is thin: more would go over the limit.
- The friends have simple faces, good from ten metres and not from two.
- The leopard's tail does not twitch and there are no birds in the air, which the brief wants at Ultra. High and Ultra differ only by mirrored water, finer shadows and more lamps, and a little more grass far off.
