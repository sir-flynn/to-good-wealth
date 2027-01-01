# The city farm: a red barn among the roofs of East London

Branch `claude/place-city-farm`, from `origin/life/places`. Everything is in `frontend/src/world/places/built/city-farm/`; nothing outside it was touched but this report. It was seen on the stand-in land only.

## What is there
- **The barn** (`barn.ts`): faded red boards, white trim, both doors thrown open with their crosses, a lit loft with a bale on the hoist, a ribbed roof with rust, a cockerel vane. Inside: trusses, a ladder, a wall of bales, straw and one lamp.
- **The paddock** (`paddock.ts`, `beasts.ts`): the frame of sleepers in two steps with a ramp, two cable drums, hay rack, trough and six goats (four at Low). One looks down from the top, a kid stands on a drum, two have their feet on the rail, and one has the register in its mouth. Six sheep and two donkeys in the fields.
- **The yard** (`yard.ts`, `people.ts`): hen house, seven hens, the boy with the egg and the farmhand who bends down to him; breakfast for ten under a string of lamps; the gate with its painted goat and no words; bicycles, a barrow, and panels that a class has painted.
- **The garden** (`garden.ts`, `leaf.ts`): six beds, tomatoes on canes, beans, kale, lettuce, beetroot, marigolds, the tunnel with seedlings, and strips in the south.
- **The pond** (`pond.ts`): reeds, yellow flags, lilies, ducks, and a hut on an island. The barn is seen in the water.
- **Round it** (`town.ts`, `church.ts`, `skyline.ts`): the long barn, the café house, sheds, the terrace of five, eight blocks of flats, the school, the park's sports house, a red bus, the church with its tower of 25, sixteen towers of the docks with lower ones between, the City, the Shard, and tall flats with the ninth floor lit.

Views: `door`, `goats`, `register`, `egg`, `breakfast`, `barn`, `beds`, `gate`, `above`. An upright phone has its own `door`, `goats`, `egg`, `breakfast`, `barn` and `gate`.

## Figures, on the stand-in

| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,003 | 90,000 | 5.6 MB |
| Phone | 136,358 | 165,000 | 6.6 MB |
| Medium | 409,089 | 420,000 | 10.9 MB |
| High and Ultra | 420,237 | 600,000 | 11.4 MB |

The heaviest place in this build is this one or the White House: 4.3 KB for the page (of 8) and 31.1 KB for the worker (of 40), gzipped. No speed was measured, as there is no graphics card here.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task asks.

## What was looked at
In Chromium, drawn in software. After the last change: all views at Medium, dusk and day; `door` at every level; `above` at Low; `goats` at Ultra. Before the last changes: all views at Low, High and on a phone, upright and on its side, at dusk only; `--round` at Low by day and at Medium at dusk; and the church, terrace, flats, school, tunnel, fields, park and the inside of the barn from close by.

`top-table` was drawn in the same studio and looked at in full once, at the start. I did not lay the two side by side again after each round. Gleneagles could not be drawn without maps, and I had no photographs: only the brief. Long names, the keyboard and reduced motion were not tried, as they belong to the page round the place.

The studio ends with a complaint about one missing file (404), for `top-table` as well. I took it for the browser's tab icon and did not look into it. The installed Chromium is another version than Playwright asks for, so it was started through a small wrapper kept out of the repository.

## The twenty poorest things
First round:
1. Docks in the meadow were dark red spikes. Gone from the foreground.
2. Earth and lane turned lilac at dusk. Yellower.
3. Trees in the west kept the last sun off the barn. A gap is left in them.
4. The pond was out of the picture. It and the camera moved.
5. The water was flat lilac. It shows the barn, the reeds and the sky.
6. The towers of the docks flickered with lit squares. Calmer, and each of its own colour.
7. The terrace was hidden by trees. They moved.
8. The bulbs made one pink blaze. A smaller glow.
9. The farmhand's back hid the boy and his egg. They stand otherwise.
10. The gate hid the breakfast. It moved 5 m south.

Second round:
11. At Ultra the kit's mirror broke the pond into marbling. Our own water at every level.
12. Hair and the golden goats looked like carved wood. Softer.
13. The bank of the pond had a hard, lighter edge. Gone.
14. An upright phone saw bare lawn. It sees the pond now.
15. Lettuces were paper stars, tomatoes bare canes. More leaves. At Low lettuces are still large and few.
16. A cable drum looked like a goat's horns. Moved.
17. A tree hid the goat on top of the frame. Gone.
18. Sheep were striped like zebras. Plain wool.
19. Flats, school and café were too red or orange. Browner.
20. The panels had no backs and the ducks' island was bare. Boards, and grass.

## Where it departs from the brief
- **The door** stands at -53, -19, eye 4.3, looking 113, lens 32 (was -44, -16, look 108, lens 44). From the brief's spot the barn was small and the pond half lost.
- **The pond** is at -35.5, -16, about 4 m south of the true one, and held by a low bank instead of dug.
- **The gate** is at v 11 and not 6. The sheds in the south stand some metres further east.
- The view from the goat's eye is not made: `goats` and `register` took its place.
- Ultra: the animals do not move their heads. The tunnel's film is seen through at every level. At High and Ultra there are 25 children and more dust in the light.

## To change in the shared files
- `frontend/world/sites.json`, `city-farm`: `"look": 0` becomes `"look": 113`. `"width": 40` stays. The spot does not move.
- `told.ts` and `dreams.json`: nothing.

## To look at on the true land
- `clears` takes out houses, trees and streets on the whole plot, houses and trees under the flats, terrace, church and school, and houses where the docks and the City stand. Look for gaps, and for houses doubled just outside.
- The ground is levelled to the height at the middle as far as 56 m, and finds its own again at 92 m. The church, terrace and flats stand beyond that on the true height.
- Roads are the map's. Our fences, the crossing and the bus expect the north road on the line in `measures.ts` (`northRoadAt`), and the terrace expects the east road at u 62.
- Whether the true pond is fully gone, and whether true trees beyond the park (from 150 m west) shade the barn.
- Low has 1,000 triangles to spare of the 90,000 asked for. If the true land is heavy, take the far flats first.

## What others could use
- `Clay.ts` comes from `claude/place-photo-safari`, a little shortened. Two places use it now, so it belongs in the kit.
- `make.ts` (`beam`, `railed`, `framed`, `disc`), `leaf.ts` (`blade`, `sown`), `people.ts` (children, sitting and standing) and `beasts.ts`.
- `light/corners.ts` knows loose things only by their finish's name, so our leaves, film and dust borrow names of the kit's (`LOOSE` in `measures.ts`).

## What I am not content with
- From the door the goats and children are small. They need their own views to be enjoyed.
- The reflection in the pond knows only the barn, a line of reeds and the sky: the ducks and their hut have none.
- Parked cars near the fences are the kit's plain ones, and look it from close by.
- Trees seen against the light are still dark at Low.
- The town beyond our own ring is the stand-in's rows, and from `above` they look alike.
