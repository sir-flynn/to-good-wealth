# fairway-tour, second round: the last green of the Old Course

Branch `claude/place-fairway-tour-2`, from `origin/claude/place-fairway-tour`. All of it is in `frontend/src/world/places/built/fairway-tour/`. Drawn on the stand-in land only and in software: never on the
true land, never on a graphics card, and no times were measured.

## The notes of the judge, one by one
1. **Arrival.** `door` stands 26 m behind the bridge. The bridge is large, a little left of the middle, with the clubhouse behind it, the red building and the row at the right, and the green and its players between.
2. **Foreground.** Dry blades, thickest near the lens; mowing bands towards the clubhouse; filled divots, daisies, and a trodden path from both feet of the bridge. Folds are higher.
3. **Light.** The sun is 8 degrees high (it was 14), behind and to the left, where it stands in the middle of July. Gold to blue, clouds lit warm, long shadows, lamps lit. The windows glow only a little: see below.
4. **The bridge.** Flat stones of uneven courses, thin stones round the arch, worn copings, lichen and moss, flags that are fewer and larger at the foot, and a sag beside the crown.
5. **The burn.** Ragged turf hangs over low mossy walls that wander; the water carries gold and blue, with ripples, weed and rushes.
6. **People.** About 350 at High, fewer at Medium, and about a third on small screens in a simpler shape: along the rails, on the bank, steps and terrace, and in a small plain stand behind the green. A board with blank plates, and flags of one colour.
7. **Players.** One putts, one crouches to read the line, a caddie holds the flag, one cannot look. Knees and elbows bend as they should; cloth has folds; caps and plain faces.
8. **`terrace` and `near`.** `terrace` looks from the height of the balcony over the first tee to the bridge, a pair walking in, the dunes and the sun on the bay, and nothing black is in the corner. `near` looks up the burn to the
   bridge. There is a first green beyond the burn, with a flag and two players; it is out of sight from `terrace` behind the folds, and best seen from `bridge` and when the arrival is turned.
9. **`beach`.** Ragged marram with bare sand between, and real tufts on it.

`bridge` was the same picture as the new `door`, so it now looks over the crown towards the evening sea. Kept as they were: the clubhouse (but for the glass of the bow), the red building and the streets.

## Ten more, found and mended
1. Cloth looked like camouflage from some way off.
2. Holes showed between the bridge's stones and its copings.
3. Lichen ran over the stones in long streaks.
4. Dark patches lay on the turf far from the burn.
5. The map's ground came through the turf in hollows. It now keeps below the lowest fold round about.
6. Turf had a yellow sheen when one looked towards the sun.
7. The sky over the town was mauve.
8. Everybody on the bank lay the same way.
9. The stand was all but empty, and the board blank white, on small screens.
10. The upright phone's `terrace` stood inside the house, and its arrival was mostly grass.

## Figures, on the stand-in

| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 87,366 | 90,000 | 7.1 MB |
| Phone | 130,109 | 165,000 | 7.6 MB |
| Medium | 393,323 | 420,000 | 15.6 MB |
| High and Ultra | 547,359 | about 550,000 | 17.1 MB |

`npm test` (3168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Of any one place, gzipped: 5.7 KB of 8 for the page, 27.2 KB of 40 for the worker. Check was not started, as `place.md` says.
No Go was touched.

## What was looked at
After the last change: all eight views at Low, Medium, High, Ultra, and on a phone upright (390x844) and on its side (844x390); `--round` at High, far and near; and the arrival beside that of `top-table`. Low and High by day were looked
at shortly before the last changes, and not again. Not compared with Gleneagles, which needs maps, nor with photographs. The game itself was not run, and the place adds nothing to its panels, so long names, keyboard and reduced motion were not tried.
The browser here is an older build than Playwright's version names, and was pointed to from outside the repository.

## To change in the shared files
As in the first report, and nothing more: in `frontend/world/sites.json`, `fairway-tour`, `"look": 225` becomes `"look": 80` and `"width": 60` becomes `"width": 75`.

## To look at on the true land
- **The bridge now runs along 142 degrees** (it was 118), chosen so that it is seen from its side and has the sun on it. It is a guess. `BRIDGE.way` turns bridge and burn together, but views and the lichen's pattern in `glass.ts` were set for 142.
- The burn bends up to 43 m aside within the course. Compare its line with the map's, and where the first green lies: `NEXT` is a guess too.
- Cameras are written from the lowered land, which now lies further below the turf: see how high they stand.
- The stand (u -16 to -11, v 31 to 48) and the board (v 54) stand between the green and the street. See that they are not in it.
- Turned to the south-west, the stand-in is empty beyond the course. The true land should fill it.

## What I am not content with
- The glow in the windows is weak, as the sun lies full on that front.
- From `door` the near bank hides the water.
- `terrace` is still the plainest view: bridge and pair are small, and the hotel is a grey block against the light.
- Close to the lens the turf on a phone is soft.
- Who looks on is made for 20 m and more. From nearer they are dolls.
- At High it costs 200,000 triangles more than the first round did. It should be timed on a card, the turf's shader first.
