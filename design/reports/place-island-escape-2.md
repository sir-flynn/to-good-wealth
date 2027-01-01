# place: island-escape, second round

Nothing outside `frontend/src/world/places/built/island-escape/` is touched but this report. Everything was drawn by the processor, on the stand-in
land. **Nobody has timed it on a card, so whether the 25 ms are reached is open.** That is the first thing to look at.

## The points of the notes
1. **50.5 ms:** reworked, not timed. See the sums below. The processor shows hardly any gain, so please time it with `--pace --without lagoon`.
2. **Sand:** done. Fine ripples that break off, trodden sand between them, wet sand that shines with the sky, weed, husks, leaves and shells along two
   high waters, tufts of grass and a creeping vine with flowers. The steps are soft hollows. The shade of palm leaves, each leaf by itself, lies before
   whoever arrives. It is laid there by hand: with the sun 7 degrees high the true shade of the crowns falls 90 m behind the camera.
3. **Where sea and sand meet:** done. Small waves come in over the shallows in bows, a film runs up the sand in bows that meet in points, with a thin
   broken edge of foam, and the beach itself swings more. From `door`, where a metre of beach is under three dots high, it still looks calm.
4. **`above`:** done. Coral stands in gardens before the edge of the reef, with sand between and a few heads near by. The mirrored mountain is smeared
   and broken up, the more the steeper one looks. The whole peak is in the picture now; it was cut off.
5. **`terrace`:** done. Broad steps with ropes go down to a landing, with a table laid for two, and the mountain over it. All four huts have them. The
   phone held upright looks straight down the steps.
6. **Hammock:** done. A cloth that hangs in a deep bow, with a woven border, threads, a larger cushion and a cloth thrown over its edge.

## What each step of the water saves
For one dot of water. "Chance" is one call of `vn`: four chance numbers and three blends. A look is one reading of a small picture (`grain.ts`), which
holds four kinds of chance at once. It is made once, 256 dots a side, two of them for the whole place.

| Step | Before | Now |
| --- | --- | --- |
| Ripples | 8 chance | 1 look, and 2 more only where a dot is under 3 m |
| Depth | worked out 3 times: 15 chance | once: 2 looks |
| Sand on the floor | 3 chance | none of its own |
| Net of light | 4 chance | 2 looks, only where it is under 8 m deep and near |
| Coral | 5 chance | 2 looks, only in the gardens |
| Foam and surf | 5 chance | none, and 2 looks within 11 m of the sand |
| Together | **40 chance, always** | **3 looks far off, 5 to 9 near** |
| Huts and lamps mirrored | 4 and 7 rounds, always | only within 130 m of the jetty, lamps only when lit |
| Light | shine of the sun and lamps worked out, then thrown away | not worked out; one reading of the sky fewer |

Each look takes one size of the picture and not a blend of two, which halves its readings. Nothing of the water's sheet lies under the sand any more.
The same was done for the sand, from about 24 chance and 8 rounds of footprints to 6 looks, and for the mountain, 33 chance to 33 looks.

**What the processor says**, milliseconds a picture at High, the best of two or three. It is bad at looking into pictures, which a card has parts of its
own for, so this proves nothing about a card, but it is no proof of a gain either:

| | `door` | `jetty` | `water` | `above` |
| --- | --- | --- | --- | --- |
| Before | 541 | 569 | 609 | 945 |
| Now | 558 | 585 | 566 | 872 |

If it is still too slow on a card, look next at the sheet of water that every place has: it lies under ours and is drawn in full as well, and a place
cannot leave it out.

## The ten poorest things that were left
1. Square grains in the sand next to the crab: gone. 2. A straight edge with a jump in colour where the sheet of water met wet sand: the wet sand goes on
under the shallows. 3. The wood from the air was a field of boxes: rounder, and crowns are painted between them. 4. The same at Low, a bare lawn: better for
the painted crowns, **still thin**. 5. Coconuts with corners: round, but not at Low or on a phone. 6. The windows were all lit alike: one in each hut is dim.
7. Posts came up through the landing by accident: now they are mooring posts. 8. Leaves on the sand glared like paper against the sun: turned from it.
9. The mirrored shoulder ended in a hard line: softer, **still to be seen in `above`**. 10. The upright phone was half empty sand: leaf shade, vine and tufts,
and it looks a little higher.

## Figures, on the stand-in
| | Triangles | Asked | Shapes |
| --- | --- | --- | --- |
| Low | 89,862 | 90,000 | 3.6 MB |
| Phone | 155,436 | 165,000 | 4.2 MB |
| Medium | 418,502 | 420,000 | 10.2 MB |
| High, Ultra | 422,780 | 600,000 | 10.2 MB |

Low and Medium have next to nothing left. What the page needs is 7.8 KB of 8, so nothing more fits there either. What is built is 19 KB of 40.

After the last change every view was drawn at dusk at Low, Medium, High, Ultra and on a phone upright and on its side, and `--round` at Medium, and looked at.
The day was seen at Medium and High a little earlier. Passed on the same state: `npm test`, `npm run typecheck`, `npm run world:guard`,
`npm run build -- --manifest`, `npm run budget`. Check was not started, as the task says.

## To look at on a card and on the true land
- The time, first at High, then at Ultra and on a phone.
- The water and sand while the camera moves: as each look takes one size of the picture, a faint step could show where the size changes. No still shows one. If it
  does, put `LinearMipmapLinearFilter` back in `grain.ts`; that costs time.
- What the first report says of the true land still holds, and so do its changes to `sites.json`. No others are needed.

## Not content with
- The wood from the air at Low.
- On a phone held upright, `crab` has the threads of the hammock across its top.
- The far hills left and right are the stand-in's, and plain.
