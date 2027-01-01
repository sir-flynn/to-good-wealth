# film-festival: the Palais des Festivals at Cannes

Built on `origin/life/places`, in `frontend/src/world/places/built/film-festival/`, and nowhere else. Looked at on the stand-in land only.

## What is there

- **The Palais.** The blank white box that hangs out over twenty-four red steps, with its slatted and lit underside and two spreading beams; the picture on its front (a low sun, a head in profile, one line of dashes); the landing with six pairs of doors under a dark blue board; the glass front, the low hall, and the prow with two leaning pictures of our own. Behind it the block with its bands of white and glass, and its roof.
- **The square.** Stone slabs with dark bands and steel plates with hands in them, the carpet with its bend to the road, ropes on posts, two banks of press in three tiers, four film lamps with barn doors, a folding chair with a clapperboard, a film camera, the public behind white barriers. Flashes go off one at a time, about twice a second. Whoever wants no movement is never flown to a place, so the flashes need no switch.
- **People.** 192 from Medium up, 45 on a phone, 32 at Low, drawn for this place: dinner jackets, gowns, two with trains, attendants in white caps, photographers with cameras.
- **Round about.** Lawns with hedges, flowers, palms and pines, blue chairs, the road with black cars, the white grand hotel, four blocks of flats with striped blinds, the second block with its curved terraces on a quay, the old harbour with boats, the beach, and the tower and church on the hill.
- **Light.** A quarter past nine in the middle of May. The rooms behind the glass are worked out in the shader: one sees their lamps, columns and guests move as one walks past. They throw light on the stones before them.
- **Views:** `door`, `top`, `garden`, `sea`, each with a view of its own for a phone held upright.

## Figures, on the stand-in

| | Triangles in all | Allowed there | In the arrival | Shapes |
| --- | --- | --- | --- | --- |
| Low | 89,818 | 90,000 | 65,504 | 4.7 MB |
| Phone | 122,144 | 165,000 | 85,626 | 5.2 MB |
| Medium | 380,146 | 420,000 | 273,205 | 11.5 MB |
| High, Ultra | 381,606 | 600,000 | 273,205 | 11.7 MB |

The page fetches 4.0 KB for it and the worker 18.8 KB. Low has no room left: if the true land is heavier, take boats, parasols or flowers first. No times were measured, as there was no graphics card.

`npm test` (3168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task says. Nothing was tried in the game itself, only in the studio.

## What was looked at

All four views by dusk at Low, phone (390x844 and 844x390), Medium, High and Ultra, by day at Medium, and turned by hand all the way at Medium, near and far. It was put beside `top-table` from the same studio. To my eye the arrival stands beside it at every level; nobody else has judged it.

## The twenty poorest things, and what was done

First round:
1. The head on the screen was a ball on a stick: now a profile.
2. The sky was that of an afternoon: darker, and blue above.
3. The rooms were cream with guests in rows: darker walls, pictures, and guests in ones and twos at two depths.
4. The steps did not read, and a pale gap lay at their foot: darker risers, and the foot put right.
5. The light on the carpet ended in a line: the carpet now carries its own, weaker with distance.
6. Shoulders and arms were stiff: rounder shoulders, arms closer in, faces with eyes and a mouth.
7. Palm trunks were far too thick: half as thick, with a fuller crown.
8. Flowers were like torn paper: smaller and closer together, and the camera further from them.
9. One saw through the prow to the sky: its missing sides were built.
10. From the sea one saw a blank roof: the camera looks at the terraces.

Second round:
1. The hotel was grey, as its floodlight shone the wrong way: turned round.
2. On small screens the steps were darker than the carpet: evened out.
3. The glass threw no light on the square: it does now.
4. The glare on the sea was like a searchlight: a duller sea.
5. The roof of the second block was empty: skylights, machines, lamps on the quay.
6. The church on the hill was red: paler stone.
7. The press were black shapes: a lamp over the carpet lights their faces.
8. A hand could turn the camera onto the roofs behind, and a film lamp stood before the lens: it turns 92 degrees either way, and the lamps moved.
9. Bare corners by the lawns, and a ragged bank before the quay: filled, and the sea floor let down there.
10. A stiff man waved close to the lens: moved away and given company.

## Where it differs from the brief

- **The arrival** stands 38 m out and 1.5 m to the left, and not 35.4 m in the middle. The sums for the prow do not work: at 44 degrees only its near edge is in the picture.
- **The underside of the box** is 8.5 m at the front and 7.9 m at the back, not 8 and 7. Doors of 2.6 m and a board of 1.7 m do not fit between a landing at 3.84 m and a ceiling at 7 m. The board is 1.6 m high.
- **The festival's roof** is over the last part of the carpet, 37 to 55 m from the steps, at High and Ultra. Over 12 to 34 m it would hide the box from whoever arrives.
- **The sea view** stands further out and lower than the brief has it, to see the terraces.
- **Ultra** has neither steps reflected in the glass nor a mirror on the harbour. The mirror was tried, and made the sea grainy from that height. Its lamps are the kit's, which are warm; the cold light on the steps is a wash.

## What has to change in the shared files

- `frontend/world/sites.json`, `film-festival`: move the spot 47 m due east, which adds 0.00058 to `lng` and leaves `lat`; `"look": 242`; `"width": 55`. The maps centred on it (`film-festival-3` to `-6`) are somebody else's to judge.
- `told.ts` and `dreams.json`: nothing.

## To be looked at on the true land

- The height of the square against the street and the sea: we level it to the spot, from the beach to the houses over the road, and take the sea to lie 6.2 m below it (`SEA` in `measures.ts`) and the harbour's quay 4.6 m below. Boats, quays and jetties stand on those two numbers, not on the ground.
- Whether the quays, the second block, the harbour's box of water and the beach lie where the map has them. They are placed by the brief's directions and distances.
- Whether `clears` takes away every house, tree and street that we build again, and leaves no gap beside the hotel and the flats.
- The hill of the old town: the tower stands on whatever the land is there.
- Low's budget.

## What I am not content with

- Seen from a few metres, the guests are still dolls: smooth faces, hands without fingers.
- The sea view is the weakest. On the stand-in the hills are bare, and the corner between the quay and the beach is rough.
- Blue chairs, hedges and lawns are in deep shade at dusk.
- By day the front is in shadow. Players never see it by day.

## Others could use

`people.ts` (evening dress, and a way to draw limbs round their bones), `trees.ts` (a slender date palm), and `rooms` in `glow.ts` (lit rooms behind a glass front).
