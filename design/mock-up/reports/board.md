# The board layout and its two views: report

Branch `claude/board-layout`, from `life/world-towns`.

## Done

- **Layout A** (`scene/layout.ts`): six dreams on islands at the ends of curved causeways with lamps and gate piers, the house set back at z = -9.2 with steps down to the causeway that passes it, Aqualot at (38, -30). The globe is where it was, radius 0.65.
- **For the towns:** `TOWN_PLACES` (six, left to right, each with `position` and `rotation`; the first is the nearest to the player), `TOWN_REACH` 5.5 and `TOWN_SCALE` 1/12. Neighbours stand 14.9 to 15.7 apart. A test holds them clear of the board, the house, the causeways, every dream on every plot, Aqualot and one another by at least 2 units, and holds all twelve plans inside the reach.
- **Where a dream stands** now depends on its way in: ask `standingOn(plot, dream)`, not `plot.position`.
- **Entries and shores** (`models/dreams/entries.ts`, `models/dreams/shore`): all 31 dreams and the berth. The shore is laid in the worker, meets the model's own ground and is paved from the gate to it. Lobby pictures are unchanged.
- **Two views:** near for play, wide for looking about. The wide one is seen before and after a game (on windows wider than they are high), for 4 seconds as a game begins, while it is paused, and on the button "See the whole bay". The player's own throw, the button or a dream ends it; one that nobody asked for also ends at a touch or anybody's throw. `lookWide()` in `scene/store.ts`, through the director.
- **Shade:** the shadow map holds the board and the house alone. Dreams and Aqualot follow the light over the picture of themselves from above, in as many steps as the new preset field `shade` (0, 8, 14, 20).

How far back the near view stands, during a game (it was 19.6, 18.2, 15.9 and 40.9): 17.5 at 1440 x 900, 16.3 at 1280 x 720, 14.5 at 1920 x 1080, 40.9 on a phone. Spaces are larger than before on a laptop. The wide view stands at 46.6, 44.4, 40.9 and more than 106.

## Looked at

In Chromium, drawn in software.

| What | How it looked |
|---|---|
| The real game with its panels at 1366 x 768, 1920 x 1080, 390 x 844 and 844 x 390: welcome, lobby, start, near, wide | Good after mending, below. On a phone on its side a long card leaves no room for the button; it comes back afterwards |
| 1440 x 900, the scene without panels: near, wide, dreams, all nine shots of the reel | Good. In "front" the castle is smaller than it was, as it is further off |
| All 30 dreams with a plinth, each on one of the plots | Every one is reached, and none has another before or behind it |
| Low, Medium, High and Ultra | No shader complained. Lamplight on the paving was too white on Low, and is dimmed there |

Mended on the way: a corner icon lay under the race and the news on a laptop (it partly did before this work), so the near view stands a little higher there; the bay button went from the bottom left to below the music; a phone's welcome screen showed mostly sky, an older fault; the far dreams of the wide view lay under the lines at the top of a phone.

## Tests changed on purpose

| Test | Change and why |
|---|---|
| `framing.test.ts`: four dreams at rest | Now **all six**, in the wide view, on eight sizes, whichever dreams they are. The near view is for the board |
| `framing.test.ts`: dreams looked at; none behind; Aqualot; past the house | The same demands, for every different way in on every plot. New: none in front of another, and Aqualot not behind one |
| `framing.test.ts`: icons behind the globe | The same, for both views. New: no icon under the race and the news |
| `shadowFit.test.ts` | Holds the board and the whole house in place of the dreams, and the box must be under 13, where it was 16 |
| `shots.test.ts` | The box of the house follows `HOUSE_POSITION`; it was written in. Dreams are where the castle really stands |
| `eaves.test.ts` | Its made-up model has the new field `crowns`. Nothing else |

New: `shore.test.ts`, `causeways.test.ts`, `townPlaces.test.ts`, and parts of `layout.test.ts` and `store.test.ts`. No limit was raised and no test skipped.

## State of the checks

- `npm run typecheck`, `npm test` (2,234 passed, 3 skipped as before) and `npm run build` pass. The board weighs 456.7 KB of its 461.7 (451.9 before). The shores are fetched with the first dream, as the dreams themselves are, so they are not in that figure.
- `stage.test.ts` failed on `life/world-towns` itself: the world stood between the painter and the scene in `GameCanvas.tsx`. Put back as on `life/world`.
- **Check does not pass**, for two reasons that were there before:
  - `game` (`npm run smoke`) gives up waiting for "The last lap". `life/world-towns` stops at the same line here. `life/finish` and `claude/towns-server` have a rewritten script. With that wait, and a later one for "What is Ada?", left out of a copy that was not kept, the whole game ran to the rematch with nothing on either console.
  - `simulations` failed `TestANormalRace` with 3 players. No file of the backend was touched here.

## Left

- A flight through the globe was not tried from the new views, only its tests.
- Speed was not measured on a real graphics card. High draws about 60,000 triangles more for the causeways and up to 9,000 for each shore; Low about 16,000 and 2,700.
- `docs/images` and `public/social.jpg` still show the old layout. Take them again once the towns stand.
- Fireworks over a dream follow the plots by themselves, and were not looked at.
