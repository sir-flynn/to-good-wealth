# place: ocean-watch, the second round

The whales and the sea are built anew, and the cameras with them. The ship, Pico and the sky are as they were. Nothing outside `frontend/src/world/places/built/ocean-watch/` was touched but this report.

## The notes of the judge
1. **Whales are logs.** Mended. `form.ts` holds a true form: a blunt head of a third of her length with rounded edges, a low step behind it, the back rising to a thick hump, knuckles, a tail that hangs. The blowhole is a slit between swollen lips, in front on the left. Head and tail are rolled differently, so that none is a tube. They lag behind the swell, which washes over them and lays them bare. Water runs off in sheets, with a gleam along the ridge. The sea knows the same form: the white water follows the true waterline, and the body, jaw and flukes show pale green below.
2. **Whales too small on arrival.** Mended. The mother lies 19 m from the lens, three quarters on, with her calf beside her. The head of her blow stands against the dark hull and its foot against the water. The tail is behind her at the left. Another lies along the ship, for `deck`, `eye` and `gaze`.
3. **Orange blow.** Mended. White mist, a little warm at dusk, thick at the hole and gone after three to four and a half metres.
4. **The eye in `gaze`.** Mended. Brown iris, pupil and glint, sunk between lids and folds; scars; the jaw pale in the water below. The opening is about 12 cm, twice the brief's 6, or it would not be seen.
5. **The reflection was a box.** Mended. Its outline follows her sheer, bow and house, is broken by the waves themselves, and softens and fades with distance.
6. **Grains and combed stripes.** Mended. No chance numbers for each dot any more. Ten sizes of wave from many directions, ripples under a metre, and gusts that roughen some of it.
7. **`above` empty and dark.** Mended in part. From 105 m off to 48, and from 72 m high to 27. Flukes and the edges of the bodies show green. Most of each body lies under its own back and cannot be seen from there, and the water is still dark blue at dusk.
8. **Straight joint between head and body.** Mended. The wrinkles begin raggedly, and there is no seam.
9. **Hard line below the horizon.** Mended. The water passes into the sky's own colour from 250 m outwards.

## The ten poorest things that were left
1. Foam lay in great sheets behind every tail: the distance to the flukes was measured wrongly.
2. White teeth stood along the mother's waterline: noise smeared down an upright wall.
3. The crane's boom ran across Pico: the arrival moved from 151 to 157 degrees, and the peak is clear under it.
4. A rail cut off like a plank lay across `deck`: the camera leans out over it.
5. Her eye did not ride the swell with her and stood out of its socket.
6. The eye was jagged at Low and on a phone: it has nearly as many points there now as elsewhere.
7. Ripples lay like the lines of a map before `eye`.
8. By day the water by the whales was mint, and their skin shone like metal: both darker.
9. Her head was smooth as paint close to: fine skin, and finer froth at the waterline.
10. On an upright phone `deck` was half bulwark, and `gaze`, `above`, `tail` and `mountain` had no view of their own: now all seven do.

## Figures on the stand-in

| Level | Triangles | Shapes | Allowed here |
| --- | --- | --- | --- |
| Low | 59,035 | 2.1 MB | 90,000 |
| Phone | 70,399 | 2.4 MB | 165,000 |
| Medium | 222,282 | 7.4 MB | 420,000 |
| High | 222,282 | 7.4 MB | 600,000 |
| Ultra | 224,670 | 7.5 MB | 600,000 |

The page needs 7.9 KB of the 8.0 allowed for one place, **and this is now the heaviest of all places there**. Whoever adds to its `shown.ts` has to take something out.

## What was run
`npm test` (3,168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as `place.md` says.

After the last change to the place, in Chromium **without a graphics card**: all seven views by dusk at Low, Medium, High, Ultra, 390x844 and 844x390; all by day at Medium; `door`, `eye`, `gaze` and `mountain` by day at Low; `--round` at Medium by dusk. Each was looked at. The project's Playwright asks for a newer browser than this machine has, so the studio was run with the Chromium that is installed.

## To change in the shared files
- `frontend/world/sites.json`, the line with `"id": "ocean-watch", "grade": "plot"`: `"look": 20` becomes `"look": 333` (the first report said 331; the arrival has moved), and `"width": 45` becomes `"width": 80`.
- `told.ts` and `dreams.json`: nothing.

## On the true land
As in the first report: the map's island lies under the water and ours stands in its place; compare its outline, and the change on the way down from the globe.

## Not content with
- **The sea has become dearer, and it has not been timed on a graphics card.** Worked out by the processor at High, one run of each: `eye` 911 ms for 656 before, `gaze` 1,383 for 954, `mountain` 916 for 711, `above` 1,434 for 891 (its camera is nearer too). About a third to a half more. Time a weak phone first. If it is too slow, the steps in `trace` and the four rays of the ship's reflection in `sea.ts` are what to lower.
- `tail`, which the judge calls good, has the same tail seen the same way, but it stands 6 m further in, so that the ship and Pico lie a little differently behind it.
- The jaw in `gaze` is a pale shape more than a jaw, and close to, the foam looks painted.
- By day, which players do not see, wet skin in full sun is still a little like polished stone.
- On an upright phone the calf is cut by the left edge of `door`.
- A hand comes no nearer than 37 m (it was 32), or her bow would fill the lens.
- The whales do not swim or breathe in and out, and the ship does not roll.
- No photographs could be laid beside the pictures here.
