# The mirrored house among its boulders: the second round

Only `frontend/src/world/places/built/invisible-house/` was changed. Everything was drawn in software, on the stand-in land: **nobody has timed this round on a
real graphics card yet.**

## The notes of the judge, one by one

1. **The hill.** Built anew in `crags.ts`. Each pile is one mass cut by upright and level joints: blocks up to some twenty metres high, sharp-edged below and worn round
   on top, with small ones caught between, slabs gone from their sides, dark gaps, brown stain and broken pieces about the foot. Twelve piles stand behind the
   house, each with a skyline written down by hand: a broken mass with a tower at the right, a long low back at the left, a gully of sand between them. The pile that
   the house runs into is made the same way. The single stones close to the house are as they were.
2. **Flat black boxes on the ridge.** They went with the old hill. None is seen in any view now.
3. **The flakes in the sand.** Gone, but for gravel where water has carried it. Wind ripples are deeper, and there are two lines of footprints.
4. **The sun in the panes.** A small hard disc with thin rays. The rays differ from pane to pane and so break at the joints. The sun stands at 3.7 degrees and no longer at 6,
   so that it is in the middle of a pane and not behind the edge of the roof.
5. **The colours.** The shade of the ranges still lies on the low ground and the foot of the hill, with a soft, ragged edge; only the upper stones are in the sun, and
   they are gold. The sky is bluer, the shade cooler and the plants greener. It works at Low too, as it is part of the finishes and no shadow (`DAWN` in `finishes.ts`).
6. **`room`.** A round rug beside the square one, a hearth that hangs from the ceiling with a fire in it, books and an open one on the table, a small table with a cup,
   laths on the far wall, pots with yucca on the steps. The pool is wider, and the view stands higher and nearer, so the water is seen from there and from the back.
7. **The visitor.** 33 m from the arrival in place of 24, in khaki and brown, walking away from the steps along the path. The double is in the glass, but from the
   arrival it is small and has to be looked for.
8. **The cost at High.** The mirror leaves out small stones, the brush on the hill, far stones, the pick-up and, before the front, the whole hill. There are also
   fewer triangles in all. Figures are below. **Whether it is 25 ms now has to be measured on the card.**

## Changed besides

The kept mirror of Low, Medium and phones, with its ragged edges, is gone. Every level now has the true one, with fewer dots on small screens. It leaves out so much that it
costs about the same, and near stones, pots and trees have whole twins. `glass.ts` is half as long.

## Figures, on the stand-in land

| | Triangles in all | Before | Asked for at most | Shapes |
| --- | --- | --- | --- | --- |
| Low | 88,800 | 86,000 | 90,000 | 2.8 MB |
| Phone | 123,200 | 112,000 | 165,000 | 3.5 MB |
| Medium | 381,100 | 412,000 | 420,000 | 10.2 MB |
| High and Ultra | 413,700 | 521,000 | 600,000 | 10.2 MB |

For one picture of the arrival, counted at the card's door with the mirror and every other pass in it:

| | Triangles before | Now | Time in software before | Now |
| --- | --- | --- | --- | --- |
| High | 1,506,000 | 985,000 | 1,011 ms | 863 ms |
| Low | not counted | not counted | 563 ms | 525 ms |
| Phone | 98,000 | 157,000 | 164 ms | 181 ms |

Times in software say little of a card: they hang on dots far more than on triangles. The phone draws more than before, as its mirror is now drawn for each picture.

Worked out and not measured: the mirror of one wall takes about 19 MB at Low and on a phone, 42 MB at Medium and High and 75 MB at Ultra, and a second wall as much again
once somebody has looked at it. The studio's own sum leaves this out.

The page fetches at most 7.1 KB (of 8) for any one place, and the worker 19.8 KB (of 40).

**Checked:** `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest`, `npm run budget`. Check was not started, as
the task asks.

**Looked at:** all views at Low, Medium, High and Ultra at 1366 by 768, and on a phone at 390 by 844 and 844 by 390; `--round` at Medium. After the last change,
which thins the plants at High and Ultra only, those two were drawn again. **Not looked at:** the studio's `day`, which players never see, and the place inside the built
game. The browser was the one on this machine, an older Chromium than Playwright asks for.

## The ten poorest things that were left, and what became of them

1. The kept mirror tore near stones and pots into steps. Replaced, see above.
2. A false second sun lay at the foot of the back glass. It came with the new sun, and is mended.
3. The first new hill was of toy blocks, all of a width. Widths now differ up to fourfold, many blocks stand uncut, and rubble hides the feet.
4. Near stones were spotted like a biscuit. The spots are faint.
5. Cracks wriggled like worms. They run nearly straight.
6. The pool could not be seen at all, as it lay under the slab of the floor; then it was as bright as a swimming bath. It is darker.
7. The sand in the shade was dead grey. It is warmer, and wedges of sun cross it.
8. A bush and a tree's twin hid the visitor. The bush may not grow there, and the tree has moved two metres.
9. The slope between the piles was bare. Two low outcrops break through it.
10. From above, the shade painted on the hill ended in a straight line at one side. It runs out softly.

## What has to change in the shared files

As in the first report, and nothing more: in `frontend/world/sites.json`, at `invisible-house`, `"look": 0` becomes `"look": 285` and `"width": 60` becomes `"width": 70`.

## To be looked at on the card and on the true land

- The time at High, and on a real phone, where the mirror is new. If a phone is slow, lower `SHARP.Small` in `shown.ts` first, then leave more out in `isSlight` in `glass.ts`.
- The piles stand on the true ground, but the skyline was composed on the stand-in hill. `HILL` in `land.ts` is a short list and easily moved.
- The shade on the slope beyond the built sand is painted (`paint` in `making.ts`) and has to meet that of the finishes.
- Low has 1,200 triangles to spare of the 90,000 asked for, and 31,000 under the limit of the tests.

## What I am not content with

- Seen from above, a faint edge still shows where the built sand ends behind the house.
- From the arrival the pool is hidden by the sofa and the height of the floor; only `room` and the back show it.
- Turned by 135 degrees, the great pile still hides most of the house.
- The visitor's figure is the kit's, and still stiff when somebody comes close.

## For others

`crags.ts` would serve any place with jointed rock: give it a spot, a size and a skyline. `mirror` in `glass.ts` is now one way for all levels.
