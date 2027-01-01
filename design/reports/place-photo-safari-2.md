# The photo safari, second round

Branch `claude/place-photo-safari-2`, from `claude/place-photo-safari`. Only the folder `built/photo-safari/` and this report are touched. Seen on the stand-in land alone, drawn in software.

## The notes of the judge

1. **The leopard.** 1.51 times as long from `door` as before, measured nose to tail on pictures of 4098 dots. The bough now lies a metre higher, bends towards the camera and then runs across the view; the camera is 1.6 m nearer, the lens 47 (was 48), the animal itself 1.28 times as large, about a big male's size. Its body stands wholly against the sky; only the tip of its tail hangs before the hill. Its gold is greyer.
2. **The waterhole.** A rim of mud with a shape of its own, which the water bays into, with prints, puddles, wet near the water and dry further out. At Low to High and on a phone the sky, sun, far bank, elephants, egrets, the fever tree and the great thorn are worked out in the water's own finish, soft at their edges, with rings round the trunks and feet. Ultra keeps its true mirror, and has no such rings.
3. **The hill.** Our own ground now ends softly: the sheet of hollows and bare earth fades out between 380 and 640 m, the paths by 420 m. The stand-in's hill has spurs and two tops, at about the height the brief gives.
4. **The plain from `kopje`.** Six paths of animals, bare patches, dark hollows with thicker, greener grass in swards, and long shadows for trees that the light's own shadows do not reach.
5. **The elephants.** The water is 8 m nearer. Two stand in it, half in profile and facing each other: one with its trunk in the water, one with its trunk at its mouth. Tusks are thicker and paler, ears wider and lighter than the body. A calf is between them and one follows.
6. **The cloud.** Its foot thins out into the haze.

## The ten poorest things left, and what was done

1. Far thorns glowed pale yellow: less sun through them with distance. 2. The crowns at Low were tan: greener. 3. Termite hills looked like hats on plates: made anew. 4. Bare soil round the kopje: grass, but thin at Low. 5. Bark was smooth as a pipe from near by: finer furrows. 6. The fever tree's leaf was in large shards: smaller sprays, at Medium and up. 7. Coarse blades below the kopje: finer and more. 8. An upright phone had no views of its own for `bed`, `kopje` and `rocks`: it has. 9. The phone's `door` had the leopard before the hill: nearer, and against the sky. 10. A far rock sat on the leopard's head on a phone: the camera moved.

## Figures, on the stand-in

| | Triangles | Before | Asked for | Shapes |
| --- | --- | --- | --- | --- |
| Low | 89,205 | 89,758 | 90,000 | 3.2 MB |
| Phone | 158,532 | 162,712 | 165,000 | 4.2 MB |
| Medium | 410,919 | 419,113 | 420,000 | 10.5 MB |
| High | 514,892 | 490,349 | 600,000 | 11.7 MB |
| Ultra | 513,308 | 491,854 | 600,000 | 11.6 MB |

The page needs at most 7.1 KB for any one place (of 8; it was 4.8), the worker 22.8 KB (of 40). `npm test` (3168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as `place.md` says.

**No time on a graphics card was measured.** The water's finish and the sheet over the plain cost more for each dot than what they replace, so the 19.8 ms of the notes should be timed again, on a phone too.

## How it was looked at

After the last change, at dusk: all eight views at Low, Medium, High and Ultra at 1366x768 and on a phone at 390x844 and 844x390, and `--round` at Medium. `--round` at High and Low was looked at just before the leopard's last growth. By day only `door`, `leopard`, `water` and `rocks` at High, half way through. The studio ran through a small wrapper outside the repository, as its Chromium is another version. Long names, the keyboard and reduced motion were not tried: the page round the place is unchanged.

## To change in the shared files

As the first report says: `"look": 90` becomes `"look": 265` in `sites.json`. Nothing new.

## To look at on the true land

- Whether the sheet over the plain (`veld` in `plain.ts`) lies clear of the ground everywhere. It is lifted 7 cm and 2 mm more for each metre from the middle; where the land is rougher it may break through.
- Whether the leopard still clears the true hills, and whether the mud meets ground that slopes.
- The colours of hollows and bare earth against the maps.

## What I am not content with

- At Low the ground by the rocks is still dark and nearly bare: there are 800 triangles left.
- On an upright phone the back of the car and the right of the crown are cut off at `door`.
- The worked-out reflections are simple shapes, without ears' edges or tusks.
- The water's edge is a little angular at Low and on a phone.
- By day the crown of the great thorn is too pale. Players do not see that hour.
- The tail still does not twitch, there are no birds in the air, and the friends' faces are as simple as before.
