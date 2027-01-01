# The box at the stadium (stadium-box), second round

On `claude/place-stadium-box-2`, from `claude/place-stadium-box`. Nothing outside `frontend/src/world/places/built/stadium-box/` was touched, but for this report. What the first report says of the shared files and of the true land still holds.

## The notes of the judge, one by one

1. **People in the box:** made anew. A body, a hand and a head are each one smooth solid with a skin laid over it, as fine as the level allows (`clay.ts`, `guest.ts`). Folds at elbow, armpit and waist; collars, cuffs, hems, a hood; four fingers and a thumb that bend; ears. Six cuts of hair are in the box or the row below it, with a flat cap and a bobble hat. Scarves go round the neck and hang down chest or back. Faces have brow, nose, eyes and mouth, and two of them shout. Cloth is matt, with knit, denim, check and seams drawn in a finish of its own. Those in the rows right under the rail are made the same way.
2. **Armchairs:** leather with piping, stitched seams and worn edges, a headrest that turns in, timber sides, a ring for a cup in one arm, and a small plate with nothing on it. At Low and on a phone the ring and the plate are left out.
3. **Scarves over the chairs:** flat knitted cloth with a fringe, over the back in folds.
4. **Players:** brighter shirts, four longer shadows each, and the play at the left goal: a shot, a keeper at full stretch, and a ball that shines a little. The companion stands nearer to the one in the cap, so that the goal is seen past them.
5. **Crowd:** the two ends wear their own colour, and some there hold up scarves. Telephones shine here and there, and red seats show between people. There are flags on the walk outside and none in the stands.
6. **`pies`:** linen in folds, plates with a coloured rim, forks (from Medium up), napkins, two sauces, a pot and cups of tea with steam (from Medium up), a lit oven, warming lamps over a tray, panelling, and three photographs: the arch at sunset, hands and scarves against the lights, and an old ground with two towers.
7. **The roof at the far right:** the scribble was the foot of the arch, seen through the gap over the last row, and not the struts. The gap is closed round the ends and corners, and half of the struts there are gone. On the long sides it is open as before.
8. **`way` and `steps`:** 2,600 people or a few more from Medium up, 1,240 on a phone and 520 at Low, in knots, on the walk, the square and the steps; flags, stalls under striped awnings, banners on the lamps, and wet paving with the lamps and the stalls in it. The trees are slimmer and greener.

## The ten poorest things that were left

1. Hair came through the cap at Low.
2. Trousers vanished where the skin was coarsest.
3. Noses at Medium had a black hole in them.
4. The skin of a forearm came through a sleeve where the hand was bent.
5. Walkers on a phone were speckled.
6. The trunks on the walk had gone green with the leaves.
7. White plates could not be told from the white cloth.
8. The light in the wet paving ended in a hard edge, and was too white.
9. A flag hung right before the camera on a phone.
10. The scarves on the stalls were a chequered board.

## Figures, on the stand-in

| Level | Triangles | Most | Shapes |
| --- | --- | --- | --- |
| Low | 89,972 | 90,000 | 6.6 MB |
| Phone | 164,866 | 165,000 | 9.5 MB |
| Medium | 417,318 | 420,000 | 16.8 MB |
| High, Ultra | 585,568 | 600,000 | 20.1 MB |

High is 25,000 over the 560,000 that the judge named, and within the task's limit. **Low, the phone and Medium have next to nothing left**, and the phone's shapes are 0.5 MB under their limit of 10, which holds the pack as well. If something has to go on the true land, take the walkers and the trees first. Of any one place the page needs at most 7.5 KB gzipped (of 8), and the worker 33.5 KB (of 40). Nothing was timed on a graphics card: the 24 ms of the first round have to be measured again.

## Checked

`npm test` (3,168 passed, 5 skipped; I skipped none), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task asks.

Drawn in software and looked at after the last change: all views at dusk at Low, Medium, High, Ultra and on a phone both ways; by day at High and on an upright phone, where I looked at four of the eight; `--round` at Low and Medium. The browser was the machine's own Chromium, as the project's could not be fetched. In it the studio ends each run with one complaint, a file that was not found (404). It did so before I changed anything, and I did not find out which file it is. There was no complaint about shaders.

I did not draw `top-table` beside it again.

## What I am not content with

- By day the inside of the box is still dark, since its lamps are off then. Only the people and the table are a little lighter.
- At Low those right under the rail are flat sheets, pale from behind.
- Fists at Low and Medium are lumps when one is close.
- High and Ultra draw the same shapes.
- The walkers stand still.
- The way in through the outer wall, and no way out to the views from outside, are as the first report tells.

## For others

`clay.ts` lays a skin over any solid that can be told as a distance. `guest.ts` makes a person from a few words: cloth, hair, hat, scarf, hands. The finishes `cloth`, `throng` (people at two triangles each) and `wet` would serve a street, a film festival or a racecourse.
