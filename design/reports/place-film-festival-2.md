# film-festival, the second round: the Palais des Festivals at Cannes

Built on `claude/place-film-festival`, in `frontend/src/world/places/built/film-festival/` and nowhere else. Looked at in the studio on the stand-in land, drawn in software: no maps, no graphics card, and not in the game itself.

## The notes of the judge

1. **The carpet**: a dark crimson with a nap, seams, folds, a hem, darker edges and scuffs. The film lamps lie on it in pools, and the far end takes a little blue.
2. **The light**: ten film lamps light the carpet, the stones, the white walls and the guests from where they stand, worked out in the finishes. Warm light falls out of the glass onto the stones. Guests have soft shade at their feet and long shadows away from the lamps, at every level, and true shadows besides where the level has them. Flashes are larger and last longer, still about two a second.
3. **The screen**: a new profile with forehead, nose, lips, chin, neck and shoulders. The dashes are gone. Of the two pictures by the prow, one is a sunset and one a moon over the sea, both without a person.
4. **The sky**: deep blue above, a few clouds, and a warm edge low down in the west. It reads more rose than apricot.
5. **The white faces**: panels that differ by a shade, joints, a fine grain, streaks, and light that falls off from below to above, on the sides of the box too.
6. **`sea`**: now from the quay of the old harbour, over moored boats and yachts to the lit old town on its hill, with lamps in the water. The corner by the quay is mended with a beach that runs into the sea, which has a view of its own, `beach`. The hills behind have villas and lights but are still rather bare; they are the stand-in's.
7. **`garden`**: the palm is moved and the steps are clear. Lamps in the grass light the lawns and hedges, and two people sit on the blue chairs.
8. **The guests in `top`**: everybody has a stance of their own, with bent elbows and knees, hands, hair and faces, and they look at each other. The nearest have fingers.
9. **Goes and time**: see the figures. Goes are about halved, but **the 25 ms is not checked**, nor the 359 ms of the first picture: that needs a card.
10. **The spot**: `sites.json` is untouched. What it needs is as in the first report.

## Figures, on the stand-in

| | Triangles in all | Allowed there | Shapes |
| --- | --- | --- | --- |
| Low | 89,752 | 90,000 | 5.0 MB |
| Phone | 147,534 | 165,000 | 6.5 MB |
| Medium | 417,512 | 420,000 | 15.7 MB |
| High, Ultra | 418,972 | 600,000 | 15.9 MB |

| Goes at High | `door` | `top` | `garden` | `sea` | `beach` |
| --- | --- | --- | --- | --- | --- |
| Before | 172 | 199 | 217 | 215 | |
| Now | 100 | 89 | 109 | 51 | 124 |

`sea` looks another way than before, so its two numbers do not compare. The crowd was 107 parts and is one; it is drawn again for the shadows, so that saving counts twice. **Low and Medium have almost no room left** for a heavier true land: take villas, flowers or press first.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. The page fetches 6.0 KB for it and the worker 25.5 KB. Check was not started, as `place.md` says.

## What was looked at

After the last change: all five views by dusk at Low, Medium, High, Ultra and on a phone both ways, and `--round` at Medium, far and near. By day at Medium, just before that change, which touches only lamplight. The arrival was put beside `top-table` from the same studio, and to my eye it holds.

## The ten poorest things that were left, and what was done

1. The pass that darkens corners took flashes and the clear roof for solid: they now go by names that it leaves out.
2. Shirt fronts let the chest through like extra bow ties: mended.
3. Hairlines too high, and a gap at the crown: mended.
4. The sides of the box were slate grey, and then lit with a hard edge: lit, and fading.
5. The flats over the road were dark beside the hotel: in the same light now.
6. The old town was grey under its lit church: a wash of its own.
7. Masts were dashed lines: round masts with stays.
8. Yachts were plain boxes: decks, glass, lit cabins and a water line.
9. Far lamps vanished: never smaller than a dot.
10. The upright `top` showed a sliver of the box's edge: turned down a little.

## To be looked at on the true land

- `ground` now also shapes the beach, 44 to 112 m over from the steps towards the sea, and lowers the ground at the foot of the second block's quay.
- `sea` stands on the quay 4.6 m under the square, and `beach` over the water: see that both are where the map has them.
- The yachts at anchor are set down only where the ground lies under the sea.
- The wash for the old town is a box in the map's own axes, 400 to 800 m west of the spot. The one for the harbour also touches houses of the map 110 to 700 m north.
- The lights on the hills stand wherever the land is higher than 9 m above the sea. They may double the map's own windows.
- The old town, the villas and the hills in these pictures are `country.ts`, which no player sees.

## What I am not content with

- The stand-in's old town is too regular a cone, and the hills behind it are plain.
- The sand is grey and empty at Low, and its wet edge shows in bands.
- Umbrella pines are dark against their lit lawns.
- On a phone held upright the carpet fills the lower third of the arrival with nothing on it.
- Guests are still a little like figurines when one comes within a few metres.

## Others could use

- `people.ts`: a whole crowd in one go, each with a stance. `FILM_LIGHT` in `glow.ts`: many lamps without true lamps. `glints`, `pooled` and `shade`: lamps in water, light on lawns, shade at feet.
- Worth knowing: washes are tested in a part's own axes, so the map's houses need a box in the map's axes; and `LOOSE` in `light/corners.ts` knows finishes by name, so a place's own see-through finishes are taken for solid.
