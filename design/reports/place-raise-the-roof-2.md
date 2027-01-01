# Biete Ghiorgis and its new roof, the second round

Branch `claude/place-raise-the-roof-2`, from `claude/place-raise-the-roof`. All of it is in `frontend/src/world/places/built/raise-the-roof/`. It was drawn on the stand-in land only, in
software: never on the true land and never on a graphics card, so its pace has not been measured.

## The notes of the judge
1. **The cross**: mended. Three raised bands half a metre wide with even gaps, pale on top, dark in the grooves, almost no lichen, and a plain cross at their heart. The frame of the west arm
   throws no shadow (its masts do), and the sun stands lower, so that none crosses them in `door`. By the studio's noon, which no player sees, a few small ones do.
2. **The church on arrival**: mended. The roof stands 1.1 higher, the open arms have rafters only at their outer ends, and the camera stands higher. All of the crosses, two fronts, the upper
   and lower windows, the side door and the porch of the main door are seen. The main door itself is in the shade of its porch.
3. **The rock**: mended in the main. Long cracks, pits, grit, puddles, lichen in rounds, pale worn paths and strokes of the pick by the edges. Pit and trench have an edge of single broken
   stones. The pit's walls have lifts, pick marks, square niches and streaks. Very close to, it is still softer than a photograph.
4. **`trench`**: mended. The trench is open to the pit now, in place of the tunnel, and the camera stands in it, at the height of somebody walking, with the church ahead through the gap.
5. **People**: mended. Women with the cloth over their heads, men, and priests in turbans, with borders of six colours, sleeves, hands, faces, sandals and prayer sticks, in seven poses and in
   groups. `chairs` sees them from the side.
6. **The dry wall**: mended at Medium and above, where it is laid of single stones, brown and grey, with flat tops, fallen ones and two ends still going up. Low and phones have a drawn wall with
   single stones on top.
7. **The land**: mended in the main. Green in tufts over red earth, strips ploughed, sown and in stubble, stones, red paths, eight round houses with thatch nearer by, and blue hills. The
   ranges one behind another are seen from `valley`, `chairs` and when one turns. From `door` itself the near hills are green and hide most of them.
8. **The light**: mended. The sun stands 31 high in place of 37, and is warmer. It reaches the church down to its second moulding and the eastern wall of the pit. The rain has light in its
   lower half and the foot of a rainbow. Lanterns are lit, with one more in the trench. The floor of the pit is in shade.

## Figures, on the stand-in
| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 83,634 | 90,000 | 3.7 MB |
| Phone | 116,610 | 165,000 | 4.5 MB |
| Medium | 417,974 | 420,000 | 10.0 MB |
| High and Ultra | 534,314 | 600,000 (the judge: 550,000) | 11.7 MB |

Passed here on the last state: `npm test` (3,168, and 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget`. Check was not
started, as the task says.

On the way the guard refused a short list of bearings and distances for the eight near houses. They were invented, but it was right about the form: a rule sets them down now.

## What was looked at, after the last change
All six views at Low, Medium, High and Ultra, and on a phone upright and on its side, in the place's own hour; at Low and Medium also by day; and `--round` at Medium. Put beside `top-table`
from the same studio at High, before the last mending. Not looked at: the flight there, the game's own page round it, and less movement.

## The ten poorest things that were left
1. The edge of the pit had a hole beside the trench. There is rock in it now.
2. Somebody who turned to the east looked straight into the new wall. It has a gate there, behind the chairs.
3. A lantern hung in the line of sight along each arm. It hangs beside the post.
4. The boards of the roof showed rows of dots from above. The faces between them are gone.
5. Stones of the wall were plain boxes close to. They have a grain, and worn edges.
6. The sheet of rock was pale and smooth from above. It is mottled, and its puddles show the sky.
7. The steps at the foot of the church were bright stripes. They are darker.
8. The walls of the trench looked like striped wood.
9. Shawls of those who sit cut through one another in red gashes, and hoods at Low came to a point or stood open at the top.
10. The far hills were as green as the near ones.

## To change in the shared files
These take the place of the first report's.
- `frontend/world/sites.json`, `raise-the-roof`: `"look": 90` to `"look": 55`, and `"width": 14` to `"width": 28`.
- `toldOf` in `told.ts` says "The real place; the buildings are ours." Better here: "The real place. The new roof is our own idea: the true church has none."
- `dreams.json`: nothing.

## To be looked at on the true land
- Triangles at Medium: only 2,000 are left below the limit for the stand-in. Grass (36,000) is the first to thin.
- The fields beyond 138 m are cloths laid 0.3 above the ground, to 430 m. Where the true land is rougher between its points they may sink in or float.
- The haze is 3.2, so that the ranges go blue. If the true ones vanish in it, take less.
- The ridge in the north-east from `door`: if it is higher than here there is less sky.
- That the land meets the rock between 36 and 78 m, and that no house of the map is left within 300 m.
- The time of each picture on a card. The rock is worked out with more noise than before.

## What others could use
`rubbleStones` in `stone.ts` with `block` in `around.ts` (a wall of single stones), `lip` in `rock.ts` (a broken edge), and `farFields` in `around.ts`.

## What I am not content with
- At Low the people are still simple: without folds to speak of, and narrow in the head.
- The walls of the trench are large smooth shapes close to, and the grain on them is stretched where they run aslant.
- From `valley` the plains below are one bare green, though that is the stand-in's.
- On a phone held upright `door` cuts off the ends of the open arms, and `pit` shows one front and a half.
- By the studio's day a puddle or two in `above` burns out to white.
- The people do not move.
