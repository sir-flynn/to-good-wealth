# place: island-escape

Built by hand in `frontend/src/world/places/built/island-escape/`, for the new spot that the brief asks for: the lagoon side of the long
eastern strip of coral, looking at 281 over 3.6 km of water. Nothing outside the folder is touched but this report. It has been seen on the
stand-in land only, never on the true land, and only as the processor draws it, not on a graphics card.

## What is there
- **The mountain**, modelled: a lopsided black thumb 727 high, sheer on the right, two ledges and a falling row of teeth on the left, on a green
  skirt with ravines, a flat-topped shoulder right of it and a long ridge left. It lies in its own shade when the sun is behind it. A cloud on its top.
- **The lagoon**, a finish of its own over the sheet of water every place has. Depth comes from the distance to the shore: clear, pale, turquoise, then
  the sharp edge to blue. The floor is drawn where the bent look meets it, with sand ripples, a net of light and coral heads, so it is see-through
  at every level, Low too. It mirrors the mountain, the huts and the lamps by sums, and at Ultra by the true mirror within 160 m.
- **The jetty**, 95 m, with ropes, lamps and steps, and a branch to each of **four huts** on piles: thatch in courses with a ragged edge, plaited
  walls, lit rooms with a bed, a terrace with two beds for the sun, stairs and a landing.
- **The beach**: coral sand with a wet edge, ripples, drift line and footprints; the hammock with cushion and book between two palms; a pair of
  canvas shoes with the crab in one; an outrigger canoe, coconuts, driftwood; coconut palms that move, screw pines, shrubs, a wood behind.
  Shadows of sharks and a ray, two terns. No people.
- A setting sun of our own, at 296 and 7 high, as the sky of the kit has no disc.
- Views: `door`, `hammock`, `crab`, `terrace`, `jetty`, `water`, `above`; `door`, `terrace` and `above` have their own for an upright phone.

## Figures, on the stand-in
| | Triangles | Asked | Shapes |
| --- | --- | --- | --- |
| Low | 89,660 | 90,000 | 3.3 MB |
| Phone | 146,472 | 165,000 | 3.7 MB |
| Medium | 419,280 | 420,000 | 9.3 MB |
| High, Ultra | 419,280 | 600,000 | 9.3 MB |

About 50,000 of those at Medium and 16,000 at Low are the stand-in's own ground. Low and Medium are close to their limits. If the true land is
heavier, take from `trees` in `shore.ts` first: the counts of the wood (`450 : 400 : 90` and `390 : 300 : 84`) are seen only from the air.
What the page needs is 7.3 KB of 8, what is built 19.8 KB of 40.

Passed on the last commit: `npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest`, `npm run budget`. Check was not started,
as the task says. No times were measured: there is no graphics card here. **The finish of the water is the dearest thing in the place** and covers
half of most pictures, so time it with `--pace --without lagoon` on a card, at Ultra and on a phone first.

## Where I left the brief
- The jetty runs from 290 to 262 (brief: to 250), the huts leave it at 27, 46, 62 and 86, and the first is on the right. As written, a hut stood right
  before the tower. The last hut looks at the mountain.
- `door` stands 12.5 behind the jetty's foot and 18 south, lens 45. The hammock is 25 south and not 17, or it hid the mountain.
- The canoe lies 8 **south** of the jetty, not north, where nobody arriving would see it.
- `above` is nearer and lower than asked (74 up): from 180 the huts were dots.
- `terrace` sits on one of the beds, eye 3.4 over the water.
- No single straws at Ultra, and the crab does not move.

## The twenty poorest things
First round, all mended:
1. The left of the mountain was a row of equal spikes. 2. Bright specks along its ridges. 3. A gap under it with sky showing through. 4. Water grey at
dusk, not turquoise. 5. Lamps mirrored behind the camera as well, as a golden patch. 6. The upright phone saw mostly empty sand. 7. From the air
a brown field with black balls. 8. Turned right round and near, the camera stood inside a hut. 9. Trunks striped like a zebra. 10. Sand in blotches like camouflage.

Second round:
11. The edge of the thatch was giant paper teeth from the terrace: now strands. 12. Cushions were bricks: now rounded. 13. Black specks on the far water at
Ultra: gone. 14. Dark dashes on the water towards the beach: gone. 15. The canoe was seen end-on, then with blunt ends: turned and raked. 16. Shoes and crab were
missing at Low, and a square of ground came through the sand: both mended. 17. The hammock's ropes stood off the trunk: mended. 18. The peak turned into a
cone when its sides were redrawn as curves for the guard: a thumb again. 19. The wood from the air looked like a lawn: undergrowth added,
better at Medium, **still thin at Low and on a phone**. 20. The water at Ultra was greyer than at Medium: less so now, **still a little by day**.

I compared with `top-table` at Medium at dusk, from its `door` only. Gleneagles I could not draw, for it needs its maps.

## To change in the shared files
`frontend/world/sites.json`, the entry `island-escape`:
- `lat`, `lng`: where the jetty is to meet the inner beach of the eastern strip, at a spot with no jetty of a hotel; the six map entries `island-escape-1` to `-6` too.
- `"look": 281`, and `"width": 120` in place of 60.
- `near` names Motu Tapu, which is no longer right: the baker has to name the new strip.
- The bearing of the summit from that spot should be 281 and its distance 3,600. If it is not, change `OUT` and the `3600` in `measures.ts`: beach, jetty,
  mountain and most views are counted from these. The sun and its disc do not follow.

`told.ts` and `dreams.json`: no word has to change. `ours: 'pavilions'` in `told.ts` is no longer read for this place.

## To look at on the true land
- **The height of the water.** A place is not told it, so `level` in `land.ts` reads it from the sea floor 880 to 1,460 m out, where `levelled` lays it at a known depth. I
  tried it with islets there and a crooked shore, and it held. If beach or huts stand too high or low, look here first. It would be better if `Work` gave the height of the sea.
- Our beach is straight for 130 m either way and then gives way to the map's shore by 230.
- The mountain of the map is let down under ours within 940 m of its middle and left alone beyond 1,180. Look for green hills that poke through the skirt or stand as a step beside it.
- The colours of the lagoon follow rings about the mountain: shallows by its shore, the reef at 4,130. The true ones are not round.
- The far hills left and right, in plain pale green, are the stand-in's. They are the poorest thing in `door` now, and the true land replaces them.

## For others
`sheet.ts` (a cloth of squares from a function), `palms.ts` (palms and long leaves that move), and the finishes `straw`, `frond`, `sandy` and the lagoon in `water.ts` could serve
other warm shores. The kit's `palm` has fewer leaves and stands still.

## Not content with
- The wood from the air at Low. There are no triangles left for it.
- The mirrored tower ends in a straight edge where nothing ripples, from the air most of all.
- The huts' windows are all lit, and all alike.
