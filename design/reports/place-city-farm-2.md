# The city farm, second round: people of cloth, goats of hair, ground that has been trodden

Branch `claude/place-city-farm-2`, from `origin/claude/place-city-farm`. Everything is in `frontend/src/world/places/built/city-farm/`; nothing outside it was touched but this report. It was seen on the stand-in land only, drawn in software. **No speed was measured, and one is needed: see the end.**

## The notes of the judge
1. **People.** New bodies (`people.ts`) and heads (`head.ts`). Cloth, wool and skin no longer shine; boots do, softly, and are muddy. Sleeves and trousers have folds and cuffs, hands have a thumb and fingers, hair has strands or curls. Faces have brow, eyes, nose, lips and ears. Children have larger heads and shorter legs than the farmhand.
2. **The high vests** are a duller yellow, dirty at the hem, with grey bands. About half of the class wears one; the others have coats or jumpers.
3. **Yard and paddock** (`trodden.ts`): a skin over the paint that draws straw, cloven prints, stones, damp earth by the trough, ruts from the gate to the barn and along the lane, gravel at the gate, chips of wood between the beds. Grass is left under the fences.
4. **The meadow**: uncut grass of several heights, with buttercups, clover and daisies in patches, a mown path, and one bench. No sheep.
5. **The pond** shows the sky from gold to lilac, trees, reeds, the barn, the hut and every duck, and is darker by the bank. It is worked out in its own finish, alike at every level.
6. **The towers** have a gold side and a lilac one, a few lit windows, and haze at their feet.
7. **Goats**: two stand side on upon a low bench of sleepers by the rail. All have a deep belly, knees and hocks, ears, a beard, slotted eyes, and locks of hair. The view `goats` has moved nearer. There are still six (five at Low); one of the two that had their feet on the rail now stands on the bench.
8. **Trees** (`trees.ts`): a plane, an ash and a young cherry, with boughs seen through gaps in the crown. Beyond the farm the kit's trees are mixed.

## The ten poorest things after that
1. Lettuces were paper stars. Hollow leaves with frills, at Medium and above.
2. Marigolds and tomatoes were eight-sided. Petals, and round fruit.
3. Wood had blurred blotches. Grain and cracks.
4. The strips in the south were brown from above. Rows of green.
5. The register goat was bald. More hair.
6. Faces broke up at Low. More points in them.
7. On a phone, `goats`, `register` and `beds` showed mostly ground. Views of their own.
8. Children on benches had bulky hips, and vests that stood off them. Closer.
9. Stones on the lane lay in a grid. Scattered, and flatter.
10. Towers were striped by day. Calmer.

## Figures, on the stand-in, as the studio counts

| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 89,271 | 90,000 | 6.0 MB |
| Phone | 156,460 | 165,000 | 7.9 MB |
| Medium | 414,921 | 420,000 | 13.1 MB |
| High and Ultra | 426,502 | 450,000, by the judge | 13.6 MB |

What the page needs is 8.0 KB of 8.0, with about 50 bytes to spare: the next finish has to replace one. What the worker needs is 38.8 KB of 40.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass on the last code. Check was not started, as the task asks.

## What was looked at after the last change
- At dusk: all views at Low, Medium, High and Ultra, and on a phone upright and on its side; `--round` at Medium.
- By day: all views at Low and High.
- Most were judged from sheets of small pictures, and not each at its full size.
- Not done: `top-table` was not drawn beside it in this round, and Gleneagles cannot be drawn without maps. Long names, the keyboard and reduced motion belong to the page round the place and were not tried.

The studio still ends with its complaint about one missing file (404), as in the first round. I did not look into it. Chromium was started through a small wrapper outside the repository, as the installed version is not the one that Playwright asks for.

## To change in the shared files
As in the first report: in `frontend/world/sites.json`, `city-farm`, `"look": 0` becomes `"look": 113`. `told.ts` and `dreams.json`: nothing.

## To look at, on a card and on the true land
- **Time it again.** The judge measured 29 ms before. There are hardly more triangles, but ground, meadow and pond now work much out for each dot. `--pace --without "own trodden ground"` says what the ground costs, and the four parts called `own meadow ...` the grass. If it is too slow, lower the four layers of blades in `sward` first.
- The trodden skin lies 12 mm above the ground. Look for flicker from far off.
- What the first report says of the true land still holds.

## What others could use
`head.ts` and `people.ts`, `trees.ts`, the finish `sward` with `card` in `trodden.ts`, and `goat`.

## What I am not content with
- Close to, hair on heads and on the golden goat's neck still looks a little carved, and the hens do so more.
- At Low and on a phone lettuces are still stars, and at Low tomatoes are sparse and four children sit at the table, not ten.
- By day, prints and stones are strong dark marks.
- Trees against the sun are dark, most of all at Low.
- From `above` the town of the stand-in is still rows that look alike.
- At Ultra the animals do not move.
