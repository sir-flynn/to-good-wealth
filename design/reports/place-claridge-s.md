# place-claridge-s: Claridge's, built by hand

Branch `claude/place-claridge-s`, from `origin/life/places`. Everything is in `frontend/src/world/places/built/claridge-s/`, and nothing outside it was touched. All of it was seen on the stand-in land only.

## What is there
- **The old house**: canted and round bays with swelling iron balconies, a middle under a steep gable with a deep round arch, two storeys of pale stone round a revolving door, six cream awnings, the octagonal corner tower with green over its parapet, the iron verandah, and the front on Davies Street with its two bays, pipes and stack.
- **The ballroom wing**: buff and red brick over pale stone, a door canopy, three storeys each a step back.
- **The roofs**: slates, dormers, eleven stacks with pots, and the white storeys with terraces, hedges and a glass pavilion.
- **The streets**: asphalt still wet from a shower, kerbs, York slabs, yellow lines, islands, railings with gilt tips and box behind them over real sunk areas, lamp posts, bollards, a pillar box, nine or ten cabs, hired bicycles, a bus far off, two doormen, some walkers.
- **The neighbours** to 128 m: rows with a width, colour and roof each, the stone house with the round corner, red mansions, and the telecom tower 1160 m off.
- **The light**: 21 June, sun 5 degrees high in the north-west. Only the top storeys catch it. Small lamps shine up the brick under every bay.

Views: `door`, `entrance`, `front`, `side`, `wing`, `roofs`, and for an upright phone `door`, `entrance` and `wing`.

## Figures, on the stand-in

| | Triangles | Limit asked for | Shapes |
| --- | --- | --- | --- |
| Low | 88,505 | 90,000 | 8.6 MB |
| Phone | 95,191 | 165,000 | 8.7 MB |
| Medium | 240,295 | 420,000 | 15.6 MB |
| High, Ultra | 240,295 | 600,000 | 15.6 MB |

Low is close to its limit. If something has to go, take the rows beyond 60 m first. The page needs 4.2 KB and the worker 19.8 KB or less, gzipped. No speed was measured: there was no graphics card.

`npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. Check was not started, as the task asks.

## What was looked at
In Chromium, drawn in software: `door` at all five levels; all views at Medium, and on a phone upright (390x844) and on its side (844x390); `--round` at Medium by day and at dusk; `entrance`, `front`, `side`, `roofs` and `wing` at some of the other levels, not at every one. `top-table` was drawn in the same studio to compare with. Gleneagles could not be: the studio needs maps for it. I had no photographs to put beside the pictures, only the brief.

## The twenty poorest things, and what was done
First round:
1. The wet street broke into zebra stripes. Calmer and softer now.
2. Balcony iron was a solid black band from afar. It is seen through now.
3. A hole showed behind the tower from Davies Street. Closed.
4. Two balconies stood on top of the tower with nothing behind them. Gone.
5. The flank of the ballroom wing rose as one great slab. It steps back with the floors.
6. The brick was fire red in the low sun. Quieter, and still red.
7. The cabs were black lumps, and one hid the door. They have glass, trim and door lines, and keep clear of the door.
8. Ground floor windows were dark. They are lit.
9. The awnings were grey. They glow.
10. Walkers wore orange and red, and the green on the tower was four leaves. Evening coats, and more and smaller leaves.

Second round:
11. The sky overhead was nearly navy. Lighter.
12. The pipe on the tower was too heavy. Thinner.
13. Shop windows were flat yellow panes. They have falling light and dark shapes of chairs in them.
14. The rooms over the door were dark. Lit.
15. The round stone corner had four sides at Low. It has six.
16. The phone saw the tower and no street. It stands in Brook Street now and sees both fronts.
17. The corners of the crossing were bare. Bollards and a pillar box.
18. The shops opposite were one black strip. Colours and blinds.
19. Cornices of the houses ended open in the air. Closed, and they meet at corners.
20. A cab drove on the wrong side, and another was cut off by the picture. Both moved.

## To change in the shared files
- `frontend/world/sites.json`, `claridge-s`: `"look": 270` becomes `"look": 118`. `"width": 60` can stay, or become 80, which is how long the front is. The spot does not move.
- `told.ts`: nothing has to change; the town's colours are in `making.ts`. If the plain version stays in use anywhere, `town: CITY` is too yellow for Mayfair.
- `dreams.json`: nothing, as the dream is a hotel square.

## To look at on the true land
- Everything of the map is left out in a square of 128 m each way, turned by 17 degrees. Any house with a corner in it goes whole, so look for gaps just outside it.
- The ground there is laid 2.6 m **under** the pavement and the streets are built over it at nought. So `at(u, v)` is -2.6, and cameras and strong lamps are written with `over(y)`. Outside, the land finds its own height again between 26 and 116 m beyond the square. If the true streets rise by more than a metre or two, look at the four street ends.
- Streets are straight here. See how the true ones join at the four ends, and whether the mews, which runs on to the east, should stop sooner.
- The neighbours are typical houses on made-up plots, not the true ones.
- The outer edge of our square has some blank party walls, seen only from far out.
- Whether the map has the telecom tower as well. Houses within 36 m of ours are left out.

## For others
`finishes.ts` has four things that could move to the kit: `SUNLESS` (keeps the low sun off walls in a narrow street at Low, where no shadows are drawn), `scrolls` and `fence` (wrought iron and spear railings on a plain face), and the wet `asphalt`, though that one has this hotel's measures in it. `setDown` in `parts.ts` sets down many of a thing of several finishes, and the cab in `traffic.ts` would do for any London place.

## Not as the brief has it, or not good enough yet
- High and Ultra have no more shapes than Medium. Real iron rails close by, shadows of the balconies from the small lamps, mirrored lights on the cars and people in the lobby are not built.
- The reflection in the street is worked out from the two fronts alone: it does not show cabs or lamps.
- Iron far off is a grey veil rather than bars.
- The hand turns 88 degrees either way from the arrival, so that nobody gets inside the block or sees the party wall. Turned to the side it climbs over the houses opposite, and from there it looks down on the hotel.
- Flags seen from straight before the door are edge on, as flags on such poles are.
- The sheer side of the tower is plain, as the brief says, and is what fills the middle of the arrival. Somebody with photographs should check it, the gable and the height of the bays.
