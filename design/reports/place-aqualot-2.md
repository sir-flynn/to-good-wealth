# Aqualot, the second round

Branch `claude/place-aqualot-2`, from `claude/place-aqualot`. All of it is in `frontend/src/world/places/built/aqualot/`. Drawn on the stand-in land only, and in software: there was no graphics card here. **Point 9, the pace, is not proven.**

## The notes, point by point

1. **The town.** Built anew. Twelve streets follow the shore one over another, with broad houses of 5 to 10 storeys side by side, villas above, a wall under each garden and green between. Cream, ochre, pink and white, about half with tiled roofs. Seven single towers and the twin one are left.
2. **The town by day.** It is the brightest thing behind her: pale walls, red roofs, green gardens. A new `day.ts` gives what stands in shade the light of sea and sky, by day only.
3. **Hard edges in the water.** Gone. The sea reads its ripples from one small picture, whose smaller copies also say how rough the water is where its ripples are too small to see. Every reflected edge is as wide as that roughness spreads it. The dotted lines by the tender were a seam between two reflections, and are gone too.
4. **Lamps in the water.** Long soft streaks towards the one who looks, with short ones by the quay and dark water between. They are laid out by rule and do not stand exactly under the lamps ashore.
5. **Trees like birds.** Everything ashore now stands on the slope as it is drawn, and no longer on the land under it. The trees are crowns of our own, in groups, green by day.
6. **The hills.** Spurs and gullies, limestone in beds, darker scrub between. The peaks behind the door are still rather pointed.
7. **The foot of the Rock.** A green wood stands there in place of the black palms.
8. **Her side by day.** The sun of the day is the same for every place and cannot be turned from this folder, so the shade is lifted, with faint threads of light from the water.
9. **The pace.** Not known to be 25 ms. The sea no longer asks any lamp or sky of three.js, and the kit's sheet of water under it costs next to nothing now. In software that did not show at High, as the town and its trees cost more than before:

| Milliseconds a picture, in software | Before | Now |
| --- | --- | --- |
| High, 640 by 360 | 252 | 270 |
| Low, 640 by 360 | 154 | 158 |
| Ultra, 320 by 180 | 319 | 152 |

The Ultra figure was taken just before the trees were made lighter. Software is a poor judge of a card. **Time High on a real one first**, and if it is still too slow, try `--without groves`. The first picture, 148 ms, was not looked into.

## The ten poorest things that were left

1. A thin line in the water astern of her.
2. Sharp contrast between dark and pink patches of water close to the lens at dusk.
3. Plain fronts in the town: arcades along the streets, and tones that differ from house to house.
4. Boats in the harbour were dark by day.
5. The yacht club was all black glass by day: broader white decks.
6. The eastern shore was bare: villas and their lights along it.
7. The twin tower was a dark slab.
8. Her foredeck was bare: teak round the cushions.
9. The quay was bare: palms.
10. The floodlight of the museum ended in a hard line on its base.

## Figures

| | Triangles | Limit | Shapes |
| --- | --- | --- | --- |
| Low | 78,000 | 90,000 | 2.4 MB |
| Phone | 122,000 | 165,000 | 4.2 MB |
| Medium | 309,000 | 420,000 | 6.6 MB |
| High, Ultra | 309,000 | 600,000 | 6.6 MB |

What the page needs is 7.9 KB of 8, so **there is no room left there**. What is built at most is 19.8 KB of 40, over all places. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says.

## What was looked at

After the last change, all seven views at dusk and by day at Low, Medium, High, Ultra and on a phone both ways, and `--round` far and near at Medium. Most were looked at on sheets, at about a third of their size, and the door at High in full. The real game was not run, so the keyboard and reduced motion were not tried.

## What has to change in the shared files

As in the first report, and nothing new: in `frontend/world/sites.json`, for `aqualot`, `"look": 300` to `"look": 284` and `"width": 100` to `"width": 160`.

## To be looked at on the true land

- All that the first report lists.
- The seven towers stand by rule, not where the real ones are. Somebody with the maps has to put them in their places.
- The streets follow the shore as it is found, smoothed over seven degrees. See that none runs through the harbour or a headland.

## What is different and may surprise

- **Ultra no longer draws the scene a second time for a true mirror.** The sea works out its reflections at every level, and the breakwater and the boats in the harbour have none.
- The box of the museum's floodlight is written out in `shown.ts`, to save room. Whoever moves the museum has to move it too.
- One earlier commit here, "Spread the town along the eastern shore...", and the one or two before it held guessed places of towers as a list, which the guard refuses. They came from no map, and rules have replaced them.

## What I am not content with

- The pace is unproven.
- From close to, the houses of the town are still simple boxes.
- The lit stern lies in the water as rather solid patches when one stands very near.

## Of use to others

`waves.ts` (ripples that never flicker and say how rough they are), `day.ts` (light in the shade by day) and `groves.ts` (trees seen from half a mile off).
