# place: lake-cabin, second round

Branch `claude/place-lake-cabin-2`, from `claude/place-lake-cabin`. Everything is in `frontend/src/world/places/built/lake-cabin/`; nothing outside it was touched but this report.
It was seen on the stand-in land only, and as the processor draws it. **The 25 ms at High are not proven: there is no graphics card here. Time `door` at High first.**

## The notes of the judge, one by one
1. **The mirrored trees**: mended. The second, coarse set of everything is gone (`mirror.ts`). The lake is a true mirror at every level, Low and phone too (`still.ts`): the same trees, mountain and sky, upside down,
   a little darker, drawn out downwards and broken by slow ripples. Trees far off and not by the water, bracken, grass and cobbles are left out of it.
2. **The smear**: gone. Bank, steps, logs and stones lie in their places and touch the shore.
3. **The arrival**: nearer and with a longer lens. Measured in the picture at 1366x768, the cabin with its chimney is 23% of its width and the plane 33%; dock and angler stand at the left, and stones with rushes in the water at the right.
4. **The light**: the sun now stands behind the woods. Rose and gold on the mountain, warm rims on crowns and smoke, cool shade below, windows that lie on the water. Mist is soft banks that face the eye.
   Before the beach it still joins into a pale band, with soft ends.
5. **The trees**: new pines with limbs and flat tufts, firs in whorls with gaps, birches on several stems, an old cherry with limbs, and the orchard of the same kind from Medium up. Two shapes of each pine and fir near by, which lean differently.
6. **The beach**: bands of sorted stones, a wet edge, a line of litter, larger cobbles, and dark under the driftwood. At Low there are few cobbles, and it is still rather plain.
7. **Time**: less, but not known to be enough. See below.

`dock`, `cabin` and `porch` keep their cameras, and plane and logs their shapes, but for the plane's fin, which is flatter. They do look different, as light, trees, ground and water are shared: see whether you still like them.

## Time
Measured with the studio's `--pace` at High from `door`, in software, the old branch and this one by turns. Each runs from its own `door`, and the best of three pictures counts.

| | First round | Now |
| --- | --- | --- |
| 1920x1080, twice | 2201, 2195 ms | 1578, 1573 ms |
| 1366x768 | 1260 ms | 966 ms |

That is 28% and 23% less. 38 ms would have to fall by 34%, and a processor does not say what a card will do: here every dot is dear, on a card less so. In a very small picture (128x72), where corners count and not dots,
an earlier state of this round took twice as long as the first round, 263 ms against 122, nearly all of it for the mirror.

What was done: the mirror is 640 dots wide (512 at Low and on a phone), without smoothing, and holds only the strip that the water can show. Grass, far woods and the map's ground are left out of the picture of depths.
Trees are drawn from the nearest to the farthest, then the floor, the water, the far woods and the sky. Mist is 26 strips drawn once each; the sheets before were drawn twice. Pebbles and needles are worked out only where they can be seen, and fewer trees stand far off.
High now draws the scene up to three times: depths, mirror, picture. **If it is still over 25 ms**: trees cost most (about two fifths of the time in an earlier state of this round), then the mirror (about a sixth). Take from `bands` in `trees.ts`, then add
`2` to the trees in `UNSEEN` in `still.ts`.

## Figures, on the stand-in
| | Triangles | Before | Asked | Shapes |
| --- | --- | --- | --- | --- |
| Low | 81,897 | 89,754 | 90,000 | 2.5 MB |
| Phone | 124,093 | 144,200 | 165,000 | 2.6 MB |
| Medium | 362,117 | 415,011 | 420,000 | 6.1 MB |
| High, Ultra | 392,117 | 445,011 | 445,000 | 6.2 MB |

What the mirror draws a second time is not in these. The heaviest place of all needs 7.8 KB of 8 for the page, which is close, and 19.8 KB of 40 for the worker.
`npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass on the code as pushed. Check was not started, as the task says.

## What was looked at, after the last change
All six views in the morning and by day at Low, Medium, High, Ultra, and on a phone at 390x844 and 844x390; `--round` at Medium in both lights. They were looked at on sheets, and `door` and `above` at High in full size.
Not tried: the game itself round the picture, long names, the keyboard, reduced motion, other browsers. The flight to the place and leaving it again were not tried either, and the mirror is new there.

## Ten more things, mended
1. Firs at Low were dark spikes. 2. The orchard was balls. 3. A hand turned about a spot in the air, and the cabin left the picture: now it turns about the yard. 4. Rock on the ridge burnt out in the first sun.
5. That sunlight ended in upright steps on a phone. 6. Pine tufts were round plates from below. 7. Ripples made jagged bands at the horizon. 8. The stones at the arrival were loaves. 9. The fin of the plane was a dome of facets.
10. Needles on the ground were purple, the seats by the fire orange and the cobbles like confetti.

## To change in the shared files
As in the first report: `sites.json` needs the spot moved 26 m towards 262 and `"look": 64`. Nothing else.

## On the true land
What the first report says still holds. Besides: the mirror lies at `LAKE`, and leaves out the map's own ground. If that stands higher than ours anywhere along the shore, its reflection is missing there.
`highest` in `trees.ts` now keeps the view open from the new arrival.

## Others could use
`still.ts` mirrors a place at every level from within its own folder. It hangs on the scene's `onBeforeRender` and tells the kit, by changing `userData.finish`, what to leave out of mirrors and depths. The kit could offer both openly.

## Not content with
- From above and from the porch, the shallow round the stones at the arrival is a pale patch in the lake.
- At Low the woods are thin from `above`, with bare slope between them.
- By day the slope's reflection is still rather plain, and the smoke by day is a straight pale streak.
- From some turns, far off, boughs of a near fir hang into the side of the picture.
