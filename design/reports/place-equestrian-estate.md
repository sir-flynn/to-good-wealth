# The equestrian estate: a stable yard in the Cotswolds

Branch `claude/place-equestrian-estate`, from `life/places`. Everything is in `frontend/src/world/places/built/equestrian-estate/`; nothing outside it was touched but this report. It was drawn on the stand-in land only, in software: never on the true land, and never on a graphics card.

## What is there
- **The yard** (`stables.ts`, `tower.ts`): three ranges of coursed honey stone round cobbles, eight loose boxes with half doors, lamplight and straw behind them, gables with dressed corners, copings and balls. Roofs of limestone slates in courses from 44 cm at the eaves to 19 at the ridge, each slate a piece of its own from Medium up. The clock tower with its carriage arch, four clocks, four gables, louvred cupola and a gilt horse that turns in the wind.
- **The arena** (`arena.ts`): 20 by 40, white rails, all eight letters on blocks that can be read from every side, three jumps, a grey in the air over the red one.
- **Horses and people** (`loft.ts`, `horse.ts`, `figure.ts`, `life.ts`): smooth bodies drawn through a few rings. Heads over four doors (two at Low), the bay led out under the arch, the next rider by the gate, a mare and foal, three horses far off, a groom with a barrow, somebody with a mug at the rail, a spaniel.
- **Round it** (`grounds.ts`, `walls.ts`, `flowers.ts`, `horsebox.ts`): the aubergine lorry with its ramp down, gravel, staddle stones, a paddock with an oak, dry stone walls, gates, roses, beds under the gables, long grass, logs, round bales.
- **Far off** (`far.ts`): the wood on the left, hedged fields up to the hill, mist in the dip (Medium and up), a church in the valley behind.
- **Views**: `door`, `yard`, `jump`, `paddock`, `hill`, `above`; for an upright phone its own `door`, `yard`, `jump`, `paddock`, `hill`.
- **Light**: golden, 1 May, sun 13 degrees up. By that sun it is about seven in the evening, as the clocks say.

## Figures, on the stand-in
| | Triangles | Asked for | Shapes |
| --- | --- | --- | --- |
| Low | 87,223 | 90,000 | 4.6 MB |
| Phone | 131,695 | 165,000 | 5.8 MB |
| Medium | 414,051 | 420,000 | 15.0 MB |
| High and Ultra | 491,004 | 600,000 | 15.4 MB |

About 63,000 of Medium are the stand-in's own ground. `npm run budget` gives the heaviest of all places built on this branch: 3.2 KB for the page (of 8) and 24.5 KB for the worker (of 40). `npm test` (3168 passed, 5 skipped as before), `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as the task says. No times were measured.

## What was looked at
Dusk and day. At 1366x768: all views at Medium; `door`, `yard`, `above` and `hill` at Low; `door` and `jump` at High; `door`, `yard`, `jump`, `paddock` and `above` at Ultra. On a phone: all five upright views at 390x844, `door` and `yard` at 844x390. `--round` at Medium (dusk early on, day at the end) and once at Low by day. Not every view was drawn again after the last small changes.

The installed Chromium is another version than the project's Playwright asks for, so the studio was started through a small wrapper kept out of the repository. It ends by complaining of one 404. I did not trace that; `top-table` gives the same one. Gleneagles could not be drawn without its maps. `top-table` was drawn once, at the start, and compared with from that. Long names, the keyboard and reduced motion were not tried: they belong to the page round the place.

## The twenty poorest things
First round, all mended:
1. Arena letters were blank blocks. 2. Joints of the stone were black and broke into dots. 3. Puddles looked like snow. 4. Hay nets looked like pears. 5. The clock's hands vanished at dusk. 6. The barrow was a green bulb. 7. Arms hung beside their shoulders. 8. Copings floated over the gables. 9. Ground came up through a corner of the arena. 10. The phone's arrival was mostly bare sand.

Second round:
11. The range beside the tower was open at its end. 12. Blank window frames on the outer gables. 13. Sand near by looked like planks. 14. Horses were orange and shone like plastic: better, still a little smooth. 15. The gravel was a lollipop seen from above. 16. Mist was not there at all, then showed as streaks from above: faint ones are left. 17. Trees close behind the arrival had no stems. 18. The valley was empty. 19. Buttercups near the lens were large flat shapes. 20. The paddock's trough was a pale block.

## Where it departs from the brief
- **Evening, not morning.** The brief gives both. In the morning the whole front would lie in shade. The words on the card speak of a morning.
- The arch is 3.35 high, not 2.8; the tower's gables reach 9.75, not 8.9, as 8.9 gave the low pitch that the brief warns of; cap 13.1 and vane 15.
- The piers stand 5.5 apart, not 4.8. The second wall is at 142 m, and the one at 95 m is left out: two together looked like one thick band.
- The horsebox stands left of the left range, so that it hides nothing. A hand comes no nearer than 32 m, or the camera meets a roof.
- Left out: tack, a rug on a door, the breath of the horses, real reflections in the cobbles. Ultra has only more grass than Medium, and what the kit adds.

## To change in the shared files
- `frontend/world/sites.json`, `equestrian-estate`: move the spot 177 m at bearing 135 (125 m east, 125 m south), which is about `"lat": 51.94288, "lng": -1.73318`; `"look": 0` becomes `"look": 100`; `"width": 60` becomes `"width": 75`.
- `told.ts`: nothing has to change; `ours: 'estate'` is no longer used once this folder is there.
- `dreams.json`: nothing.

## To look at on the true land
- The yard lies at nought, which the guide says is the ground at the spot: see that this still holds once the spot has moved. The arena lies up to 0.5 m lower; on a steeper slope look at the bank between them.
- The map's trees are left out within 175 m and the wood on the left is ours, u -97 to -184. Look for a gap or a doubling where the true wood goes on.
- Our hedges, both up the hill and down to the west, follow a pattern and not the true fields. Where the map has its own they may cross: `HEDGES` in `far.ts`.
- The church at 246 degrees, 800 m: only its own 24 m are cleared. Move `CHURCH` to the true one, or take it out.
- Low has 2,800 left under what was asked, Medium 6,000.

## What I am not content with
- The view west, over the stand-in, is bare beyond 800 m. The true land should mend that.
- People are good from ten metres, and plain from three.
- At dusk the sky's rose colour lies over the sand and the gravel, which are honey-coloured by day.

`Skin` in `loft.ts` (smooth bodies from rings), `slates`, `bar`, `pole` and `turned` in `shapes.ts`, and `dryWalls` in `walls.ts` could serve other places.
