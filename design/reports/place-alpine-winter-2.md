# place-again: alpine-winter, the second round

Branch `claude/place-alpine-winter-2`, from `claude/place-alpine-winter`. Nothing outside `frontend/src/world/places/built/alpine-winter/` was touched but this report. New files: `river.ts`, `lanes.ts`, `skiers.ts`.

## The notes of the judge, point by point
1. **The far woods.** Mended. The finish of the snow now follows each ray through squares of 8.5 m (12.5 m from about 2 km on) until it meets a tree, so every fir stands upright, hides those behind it and keeps its place from wherever one looks. Thick in gullies, thin towards the tree line, with the lanes of avalanches through it.
2. **The river.** Mended. It comes out of a ravine in the western slope, between banks of snow, and a wooded fold of the land hides where it comes from.
3. **The sun on the Matterhorn.** Mended. Its lower edge is a thrown skyline, and ribs that stand out are lit before the rest.
4. **The foot of the Matterhorn.** Mended. Glaciers that go down in steps, spurs that run on from its ridges, and bands of rock.
5. **The village.** Mended. Nine lanes with two worn tracks, lamps on posts, bridges, chalets of ours turned to the lanes, footpaths to their doors, fences, trees in gardens, snow piled at walls, smoke from about four chimneys in ten. Half a metre of snow or more on every sloping roof, those of the map too. Large houses of the map with flat roofs are only white.
6. **The single firs.** Mended. Groups of two to ten, old ones in the middle and young ones round them, with snow on them; also along the river and on the folds.
7. **The speed.** Better, but **25 ms is not proven**: there is no graphics card here. In the arrival at High 272,840 triangles, where it was 370,583. Drawn in software at 683x384, two runs each by turns: 255 and 242 ms, where the first round takes 337 and 343, so a good quarter less. The new woods ask more of each dot and a card may weigh that otherwise: please time it with `--pace`. What went: the ground of the map, which lay unseen under our snow; the back of the Matterhorn; every spray on trees that nobody stands near. Woods and far land are cut in slices, so those behind the camera are left out. The near snow, the valley and the castle are still each drawn whole.
8. **The skiers.** Mended. Five figures of our own in quiet colours: two who come down the tracks with bent knees and poles, one with the skis on a shoulder, one who buckles up, and the guide. They are left out at Low, as people are everywhere; a phone has them.

## The ten poorest things that were left
1. The snow thrown up round the landing place had pointed facets: mended.
2. Trees in the gardens nearest to the `village` view looked like paper cones: finer ones there.
3. Pale houses of the map were blank: darker walls.
4. Nothing led from the lanes to the doors: footpaths.
5. The mist on the river ended in an upright seam: it thins out.
6. The roof of the church was a thin sheet: snow with an edge, and boards under it.
7. The Matterhorn's snow broke up into dots: what is finer than a dot melts together. Its outline is still a little jagged.
8. Trees in the middle distance were black: snow on them, also on the larches.
9. The land to the left of the Matterhorn ended in an upright step: it rises as a hollow does.
10. The phone's `village` looked down on an empty field: another spot.

## Figures, on the stand-in
| Level | Triangles | Before | Limit here | Shapes |
| --- | --- | --- | --- | --- |
| Low | 74,221 | 89,508 | 90,000 | 3.8 MB |
| Phone | 119,703 | 149,404 | 165,000 | 5.2 MB |
| Medium | 311,224 | 403,802 | 420,000 | 11.7 MB |
| High, Ultra | 311,224 | 403,802 | 600,000 | 11.7 MB |

The largest of any place, gzipped: 6.7 KB for the page (of 8), 26.3 KB for the worker (of 40). The arrival at High is drawn in 164 goes, where it was 121.

`npm test` (3,168 passed, 5 skipped), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as `place.md` says.

Seen after the last change, drawn in software: all views at Low, Medium, High and Ultra at 1366x768, on a phone at 390x844 and 844x390, and `--round` at Medium. By day all views at Medium, before one last change to the snow on larches. The studio ends each run with a complaint about one file that it cannot find (404); the first round does the same here, and all pictures were drawn. Not seen: the true land, a graphics card, and the place inside the game, so the keyboard and reduced motion are untried.

## To change in the shared files
As the first report says; nothing new. Two things here would be better in the kit:
- `snowed` in `village.ts` wraps `to.add` to lay snow on the roofs of the map, as those are built after ours. A `snow` in `TownLook` would do it properly.
- `making.ts` takes the part called `ground` out of the model. A word in `Made` for a place that covers all its ground would do the same.

Others could use `FIRS` in `finishes.ts` (woods far off), `spire` in `grounds.ts` (a snowy fir in about twenty faces) and the figures in `skiers.ts`.

## To look at on the true land
- All that the first report lists, but for green that comes through the snow: the map's ground is no longer drawn.
- **Our lanes are invented** (`LANES` in `lanes.ts`) and clear houses of the map within 4.5 m, and our chalets those within 9.5 m. Whoever has the maps should bend the lanes to the true streets.
- The river follows the lowest line, but its ravine and the folds (`RAVINE`, `FOLDS` in `river.ts`) are invented. See that they fit the true slope.
- Nothing hides the edge of our snow 16 km off now: look for a gap at the horizon.
- The stand-in was changed too: its river lies 65 m further west and its houses are no longer on a grid.

## What I am not content with
- The woods right across the valley are a little even, and at their lowest edge, near `village`, the painted trees are plainer than the real ones.
- The outline of the Matterhorn shows small steps. I think that the depth buffer is too coarse at 8.8 km, which cannot be mended from here; look whether a card shows it.
- By day the woods against the sun are grey. Players do not see that hour.
- The slope east of the landing place is bare when one turns the camera round.
