# place: ocean-watch

A research ship among sperm whales off Pico, in `frontend/src/world/places/built/ocean-watch/`. Nothing outside the folder was touched.

## What is there
- **The ship**, 47 m, in the brief's measures: navy hull with welded plates, red below and a white line, anchors with rust under them, depth marks, round lights, slots in the bulwark; the house with square windows in dark frames, bridge windows that lean out, an open lit hangar and laboratory, funnel, mast, radar, domes, rafts, rails and stairs; on deck the ochre stern frame, the crane with its ring of bottles over the side, the winch, the rubber boat, the box laboratory, ropes, a bucket and a wet patch.
- **Eight people**, each in a pose of their own: you with the long brush, one pointing, one with a notebook, one leaning out, one at the crane in a red helmet, one on the boat deck, one on the bridge wing, one at the bow. Four at Low and on a phone.
- **The whales**: a mother of 11.5 m beside the ship, turned so that her eye looks up at the deck, her calf, a third one blowing nearer to the camera, and the tail of a fourth going down. The blow leaves the front of the head on the left and leans forward and to the left. Skin wrinkled behind the head, smooth and scarred on it.
- **The sea**: a true swell that whales, buoy, foam and birds ride, ripples, a white line and slick water round whatever lies in it, paler green over the bodies, and the ship upside down in it. All of it at every level.
- **Pico**: the mountain with its small cone at the left, its collar of cloud, fields behind dark walls, woods, bare lava, black shore, houses along the road and a village. All round, open sea where there is none.
- A listening buoy, shearwaters, and at Ultra three dolphins.

Views: `door`, `eye` (low beside the whales), `deck` (down from the rail), `gaze` (her eye, close), `above`, `tail`, `mountain`. An upright phone has its own `door`, `eye` and `deck`.

## Figures on the stand-in

| Level | Triangles | Shapes | Allowed here |
| --- | --- | --- | --- |
| Low | 45,739 | 1.7 MB | 90,000 |
| Phone | 57,103 | 2.0 MB | 165,000 |
| Medium | 173,298 | 5.7 MB | 420,000 |
| High | 173,298 | 5.7 MB | 600,000 |
| Ultra | 175,686 | 5.8 MB | 600,000 |

Of Medium, 45,000 are the map's ground, which lies under the sea. The heaviest place of all needs 5.6 KB of 8 for the page and 19.8 KB of 40 for the worker, this one among them.

## What was run
`npm test` (3,168 passed, 5 skipped as before), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` all pass. Check was not started, as the task says.

Seen in Chromium without a graphics card: at Medium all views by dusk and by day, and `--round` in both; at Low all views by dusk, and `door` and `mountain` by day; on an upright phone all views by dusk; at 844x390 `door` and `gaze`; at High `door`, `tail` and `above`; at Ultra `door` and `gaze`. Not every view was drawn again after the last small changes to the island.

## The twenty poorest things
First time:
1. The flukes were two round halves: now broad triangles with a notch and nearly straight hind edges.
2. The ship's reflection was hard-edged boxes: softened by several rays for each dot.
3. Breaking crests were white shards: fewer, finer and fainter.
4. White streaks met in a point on the whales' foreheads: gone.
5. No eye was to be seen: she was rolled the wrong way. She now leans 28 degrees, not the brief's 15, which leaves the eye under water, and has a view of her own.
6. Patches of light field hung like shafts on the mountain: taken out.
7. Stays and aerial wires broke into dashes: thicker and paler.
8. A bright line lay in the sea where the sheet with the swell ends: the two now overlap by 500 m.
9. The green round the whales was a neon outline: weaker and wider.
10. A seam ran along the whales' backs, and the blowhole was a block: both remade.

Second time:
1. On an upright phone the mast hid the mountain: another bearing, and both are clear.
2. A bollard filled the foot of the deck view: moved.
3. Pale upright bars remained on the island at dusk: the folds of its net, now lit from its true slopes.
4. Bollards came through the bow: moved in.
5. A dark patch lay before the bow in the water: cut back.
6. Turned to the stern and near, the frame filled the lens: a hand comes no nearer than 32 m (the brief had 14).
7. Shearwaters were seen edge-on as dashes: they fly higher.
8. The summit was a mesa at Low: its net now runs over the very top.
9. The mountain was too pale by day: less air before it.
10. The island ended in the west in a small cliff: it runs out into the sea.

## To change in the shared files
- `frontend/world/sites.json`, the line with `"id": "ocean-watch", "grade": "plot"`: `"look": 20` becomes `"look": 331`, and `"width": 45` becomes `"width": 80`. The spot stays.
- `told.ts` and `dreams.json`: nothing. The name and the words are right.

## On the true land
- **The map's island is not shown.** `ground` in `making.ts` lays all of it under the water, and `clears` leaves out its houses and trees, because the mountain is 15 km off and a pack's ground seems to end before that. `island.ts` draws the whole island from the brief's bearings and heights, so it should look the same there. Compare its outline with the maps, above all from 340 to 070 degrees.
- Heights of cameras count from that floor, 2.5 m under the sea (`SEA` in `measures.ts`). See that the pack puts the sea at nought here, as `level.ts` says it does.
- On the way down from the globe the maps show the true island and the place ours: look at the change from one to the other.

## Others could use
`Solid.ts` (pipes, skins and turned things that share their corners, light in memory), the sea in `looks.ts` with `swell.ts`, and `blow`.

## Not content with
- From `door` you, with the brush, are a few dots behind the bulwark, and the near whale is dark against the hull at dusk. The third whale and the tail carry the picture.
- The ship does not roll at Ultra, as nothing in a place moves but in its own shader. The whales ride the swell but do not swim or breathe in and out.
- The reflection is worked out from a few boxes, not mirrored: no crane or mast in it, and from afar its sides are a little straight. `mirror` was not used, as the sea is a finish of our own.
- Nothing was timed on a graphics card. The sea works hard for each dot: time it on a weak phone first.
- No photographs could be laid beside the pictures here; the likeness rests on the brief.
