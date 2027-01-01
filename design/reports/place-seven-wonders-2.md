# place-seven-wonders, second round: the Treasury at Petra

Branch `claude/place-seven-wonders-2`, from `claude/place-seven-wonders`. Only its own folder was touched. The carved front, the niche, the hour and the way in are as they were, and so are `steps` and `above`, but for the rock round them.

## The notes of the judge
1. **Near walls of the gorge.** Drawn again at three to ten times the fineness of the cliff, up to 16 m: thin beds, scallops, splits, chipped edges, bands of colour, and warm light from the sunlit side.
2. **Cliffs like cloth.** Beds with true ledges, blocks that stand out or have fallen out, upright joints, dark streaks of water, and swirls of red, cream, mauve and ochre, most of all in the gorge and the Outer Siq. Faces are rounded into one another less.
3. **Ground in the shade.** The old road, whole at the Siq and lost under sand further on; drifts, ripples, footprints, gravel, more pebbles, dry grass, and warmer sand towards the sunlit cliff.
4. **Paper bags.** Eight plain brown ones with sand in them, in a row beside the stall. None in the arrival.
5. **Visitors.** Nineteen of our own in place of the kit's figures (nine on a phone, five at Low): hats, caps, rucksacks, scarves, skirts; they walk, point, sit, and take pictures. Dusty colours.
6. **Juniper.** A crooked trunk with a dead limb and open pads of green, on a ledge made for it.
7. **Bare plaza.** A table with bottles of coloured sand and headcloths, scarves on a line, a seller, rugs, two people on the bench, a third lying camel, a heap of saddle and cloths, its keeper, and a dog asleep. At Low the camel, gear, keeper and dog are left out.

## The ten poorest things after that
1. The hidden ground showed as cones at the foot of the cliff: the rock keeps in front of it.
2. The paving floated like stepping stones: lower, paler, and laid to the sand.
3. Footprints like drops of water: smaller and fainter.
4. The swirls looked like a contour map: broader, each colour by itself.
5. The nearest walls still looked melted: hard thin beds, which fade with distance.
6. Green bushes like clipped box on the sand: tussocks of straw.
7. Shrubs on the cliff like dark balls: fewer, flatter, paler.
8. Oleanders like balls: several plants to each, and more flowers.
9. Half of `siq` and `outer` was bare sand on an upright phone: a new view for `siq`, and another for `outer`.
10. Things in the wrong spot: the wall hid the bicycle's wheel, a walker's dark head was lost against the rock, and a photographer stood before the lens of a phone on its side.

## Figures, on the stand-in
| Level | Triangles | Before | Limit in the task | Shapes |
| --- | --- | --- | --- | --- |
| Low | 89,261 | 80,273 | 90,000 | 3.1 MB |
| Phone | 136,384 | 107,648 | 165,000 | 4.4 MB |
| Medium | 364,346 | 250,632 | 420,000 | 10.8 MB |
| High | 475,838 | 298,482 | 600,000 | 14.3 MB |
| Ultra | 475,838 | 298,484 | 600,000 | 14.3 MB |

The most that any one place needs is 3.6 KB of 8 for the page and 24.0 KB of 40 for the worker. `npm test` (3168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as `place.md` says.

**No graphics card here.** Drawn by the processor, and timed in turn with the first round, twice each: a phone's picture takes about 11% longer (220 ms for 198), Medium's 16% (715 for 617). That tells how much heavier it is, and not how fast it runs.

Drawn and looked at after the last change, in its own light: all views at Low, Medium, High and Ultra (1366x768) and on a phone (390x844 and 844x390); `--round` at Low, Medium and on a phone. `--round` at High was drawn before the last change, which moved one visitor. `day` was looked at once, at Medium, before the last small changes. The browser is an older Chromium than the one the repository pins.

## What is to change in the shared files
As in the first report, and nothing new: the pin in `dreams.json` and the width in `sites.json`.

## To be looked at
- On a real card: the time of the rock's shader on a phone (`--pace`), and whether the thin beds flicker while the camera moves.
- The journey in through the Siq. Its walls come up to about 0.25 m nearer to the line than before; by the sums some 1.6 m stay free on either side at the height of the eye. It was not flown.
- All that the first report lists for the true land. Low has only 739 triangles left under the task's limit.

## What I am not content with
- Visitors do not move, and their faces are plain close by.
- At Low there is little in `outer`, and the shaded cliffs are dark there.
- In `siq` the sunlit wall high up in the crack is streaked where it is seen almost edge on.
- An upright phone still has much sand in the lower third of `siq` and `outer`.
- In the studio's `day` light still leaks along the left edge of the niche. No player sees that hour.
