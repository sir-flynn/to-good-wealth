# The Balmoral, second round

Branch `claude/place-the-balmoral-2`, from `claude/place-the-balmoral`. All of it is in `frontend/src/world/places/built/the-balmoral/`. Drawn on the stand-in land only, in software: never on a
graphics card, never on the true land, and with no photographs beside it.

## The judge's points
1. **The arrival**: nearer and lower. Broad steps lead from the pavement to a terrace with café tables, tulips, trees in tubs and people; people walk home along the street, a bus is close by, and
   wet stone holds the lamps. Fallen leaves are there, but too small to be seen from the arrival. The tracks still turn north before the hotel, so none are in this picture.
2. **The light**: blue dusk in the shade, gold where the sun still falls. Floodlight rises in beams from the balcony, the cornice, the feet of the domes and the tower. Every window of the hotel has
   a room behind it, with walls, a lamp, a picture and curtains, that moves as one passes. Lamps shine on the pavement.
3. **The stone**: courses of five heights and blocks of any length, renewed and blackened ones among them, soot under ledges and sills, and smooth pale stone for frames and mouldings.
4. **The old town**: three close rows along streets that climb the ridge, with gables, dormers, chimneys, lanes, a wall and a wooded bank. The land beyond lies in haze. From `above` there is still
   bare ground between some blocks: that is the stand-in.
5. **Princes Street far off**: even fronts with porches down both sides as far as the bend, then Calton Hill with its tower, its columns and trees on its slopes. It no longer rises like a ramp.
6. **Flowers**: clumps of tulips with leaves, stems and cups, in drifts of one colour inside low box hedges.
7. **Cabs**: the tall cab of Claridge's, copied into `cab.ts`.
8. **High goes beyond Medium** by 74,000 triangles: turned balusters, carved shields and garlands, finer brackets, iron cresting on the roof and denser flowers.

## The ten poorest things that were left, all mended
1. Tulip heads hung in the air without stems at Low and on a phone. 2. Without shadows, Low had the sun on everything: the houses over the way now shade the street there. 3. That shade also fell by
day. 4. One bow window was a flat red pane. 5. Register House was dark and its doors were black squares. 6. Dormers were flat yellow. 7. A tree in a tub hid the hotel at the arrival. 8. A bus filled
`entrance`. 9. Four views had no upright one and were cut off on a phone. 10. Walkers in pale coats vanished before the wall, so that only legs were seen.

## Figures, on the stand-in
| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 89,701 | 90,000 | 7.5 MB |
| Phone | 110,985 | 165,000 | 8.1 MB |
| Medium | 417,937 | 420,000 | 17.6 MB |
| High and Ultra | 491,907 | 600,000 | 18.0 MB |

The largest place, gzipped, is 7.5 KB for the page (of 8.0) and 28.9 KB for the worker (of 40). `npm test`, `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started,
as the task says, and no Go was touched.

## What was looked at
After the last change, by dusk: all eight views at Low, Medium, High, Ultra and on a phone upright (390x844) and on its side (844x390), and `--round` at High. Before the last small mends (flowers,
coats, the colours of rooms, the upright arrival): all views by day at Low and Medium, and `--round` at Low and Medium. The place adds nothing to the page's panels, so long names, keyboard and reduced
motion were not tried.

## Changed, though the judge called it good
- `hill` stands 52 m further back with a longer lens, as the new rows of houses stand where it stood. `west` moved 5 m.
- The new light, stone and windows are on everything that was praised. The shapes of the hotel, tower, Monument and Castle are as they were, but for the carving, the brackets and the cresting.

## To change in the shared files
As in the first report: in `frontend/world/sites.json`, `the-balmoral`, `"look": 20` becomes `"look": 92`. Nothing else.

## To look at on a card and on the true land
- **The time it takes.** Wet stone works out its mirror for every dot, with fourteen lamps, at every level, and every window works out its room. Time this first. If it is slow on a phone, shorten `LAMPS` in
  `measures.ts`.
- **Low and Medium have almost nothing to spare** before the true land is added. Take the back row of the old town first.
- Our street now runs to u 300, and the map's houses and streets beside it are cleared. See how it meets the true bend and slope of Calton Hill: ours is level.
- The old town clears the map from u -334 to 152 and v 144 to 268, and stands on the true ground there.
- `hill` stands 46 above the ground under it. On the true hillside that may be too high.
- The shade at Low is worked out for this hour and this sun. If the day or the hour changes, change `SHADED` in `stone.ts` too.
- The haze is strong, at 7.5. The true distance may want less.

## Not content with
- The upright arrival shows the tower whole, but only half of the west front, over a good deal of bare paving.
- At Low and on a phone the neighbours' windows are painted, and most people and the chairs are left out.
- From `above` the market's terrace is still a large plain floor.
- Ultra has no shapes that High has not. The moving tram, the haar in the valley and the haze round the floodlights are still not built.
