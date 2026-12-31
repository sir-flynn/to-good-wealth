# Where everything stands, the camera, and the guards

## 4. Where everything stands, and what layout A breaks

All in `scene/layout.ts`. Units are about one tile; x right, z towards the player.

| Thing | Now | Layout A (mock-up `world2/src/board/plan.js`) |
|---|---|---|
| Rings, tiles, dice deck, pillar box | lines 17-20, 88, 91 | unchanged |
| Globe | (0, 0, 1.12), radius 0.65 (line 87) | same spot, **radius 0.8**, new object (`world2/src/globe/object.js:11`) |
| House | (-0.5, 0, -5.8), scale 0.8 (line 81) | front at z = -9.2, with steps from the board |
| Six plots, in order of spaces 4, 9, 12, 20, 25, 28 | (-9.1, -2.4) (-5.8, -13.8) (9.2, -14) (12.2, -8) (10.4, -1.7) (-9.3, 4.9) (lines 72-79) | (-16, 0.8) (-14, -10.8) (14.4, -12) (17, -0.8) (13.6, 11.2) (-12.6, 12.2) |
| Way to a plot | square-cornered slabs, `path` | curves, 0.8 wide, with lamps |
| Aqualot | (19, 0, -17) (line 84) | (38, 0, -30) |
| Player towns | none | arc from (-26, -11.5) round to (25, -13.5), farthest at z = -35 |

**How far back the camera must stand** (measured with the game's own `frame()` arithmetic and its real insets; tile size is a 1.2 unit space at that distance):

| Window | Now | Terrace only | All six dreams of A |
|---|---|---|---|
| 1440 x 900 | 20.9, 64 px | 17.3, 77 px | 46.5, 29 px |
| 1280 x 720 | 19.2, 56 px | 16.2, 66 px | 44.1, 24 px |
| 2560 x 1080 | 13.7, 117 px | 12.0, 134 px | 32.2, 50 px |
| Phone 390 x 844 | 40.9, 31 px | same | about 108, 12 px |
| Phone on its side | 16.1, 36 px | same | 43.9, 13 px |

The mock-up's seat is at 42 with a panel in the corner only; the game has a 352 px column and a 128 px strip as well. **Suggestion:** play from the near view (the mock-up has one at 22.4, `world2/src/board/views.js:9`), and use the wide one at the start of a game, when nothing is asked of anybody, and from a visible button. People did not know the board could be zoomed.

**What changes with the layout:**

| Where | What breaks or must follow |
|---|---|
| `layout.ts:61-79` | `Plot.path` becomes a curve. Rotation should come from the gate and from which side each model is entered |
| `board/geometry.ts:102-115, 127` | `layWalkway` handles only square corners: length is added along x and z, not measured |
| `models/dreams/*` | The mock-up sets the entry side and shift for its **six** dreams only. All 31 need one, plus a shore round the plinth |
| `camera/framing.ts:29, 41, 45-57` | House roof written in as z = -9.5; the four dreams "beyond" are plots 1 to 4; the default view |
| `layout.ts` azimuths | Each plot's best side has to be found again |
| `camera/CameraRig.tsx:107-116` | The gentle follow is tuned for a board near the centre |
| `environment/Lights.tsx:9-10` | Shadow box reaches 13; A's dreams stand up to 17 out plus a plinth, so **most would lose some or all of their shadow** on Medium and High |
| `cinematic/shadowFit.ts:8` | House written in to z = -10.2 |
| `reel/shots.ts:11, 67, 78, 79` | "castle" is plot 5, and "front" looks along the near row with the castle at its end. "bay" frames terrace and castle |
| `celebrations/shows/display.ts:62-78` | Fireworks behind a dream open 6 to 11 beyond it. It follows the plots, but check against towns |
| `models/house` / `WindowLight.tsx`, `hazeUniforms.ts`, `neighbours.ts` | Follow `HOUSE_POSITION` by themselves. Look at them again |
| `docs/DESIGN.md:58`, `docs/images/*`, `public/social.jpg` | Say or show the old layout |

**Not affected:** labels (they hang on spaces, the globe and the pillar box: `Landmark.tsx:13`, `DreamSpace.tsx:39`, `Globe.tsx:20`), pieces, dice, stamps, owner bars, and the **lobby pictures**, which draw one sculpture without the board (`frontend/tools/dreamPictures/page.tsx:37-48`). The lobby's live view does move, as it looks at plots.

**Tests that will fail and should be rewritten on purpose, not loosened:**
- `camera/framing.test.ts:132` at least four dreams at rest on five laptop sizes. Needs a decision: near view or wide view?
- `:140` no dream behind the one looked at; `:154` none before or behind Aqualot; `:169` every dream seen past the house.
- `cinematic/shadowFit.test.ts:26` the fitted box stays under 16 from centre to edge. A spans about 19 each way, so it cannot. Aim shadows at the board, and give dreams and towns painted shade.
- `reel/shots.test.ts:18-40` the house box is written in as z -4.4 to -9.5.
- `:98` the globe hides no icon. Worked out here: today's globe hides none, but the mock-up's larger one **would hide spaces** from the usual laptop view (inner 10 and 11, outer 13 and 14 at 1440 by 900; also inner 9 on a very wide window). Keep the radius at 0.65, or move the camera.
- Should pass unchanged: `layout.test.ts`, `seats.test.ts`, `board/plainBill.test.ts` (the pillar box must clear the globe by 1.32 of its radius, so **the grander stand may not be wider than that**). The new ball passes that.

## 5. Camera and board store

`scene/store.ts:8-32` holds what the scene shows: `marked`, `moving`, `viewing`, `covered`, `recentred`, `shot`, `jumps`, `picture`.

- **Order of command** (`CameraRig.tsx:47-55`): the reel's `shot`, then `viewing` (a dream on a plot, the only thing that can be looked at today), then the board. A player who takes hold keeps the camera until the subject changes (line 59).
- **Who moves it now:** a dream's card (`ui/card/useDreamInView.ts`), a favour, "Go and look" (`ui/dream/DreamLifeNews.tsx`), the dream's name by your money (`ui/money/DreamButton.tsx`), the win screen, the lobby and the reel. So Queensdown House is already visited in all of these, like any dream; property, business, hotel and residency never move the camera.
- **What takes it back:** any dice or piece setting off clears `viewing` (`store.ts:35-37`), and so does leaving the game screen (`Hud.tsx:48`).
- **What to change:** make `viewing` a choice of subject (`dream`, `building` on a street, `town`, `space`, `place` through the globe, `world`), with one owner of the camera and a queue. `Dolly.ts` already eases on a logarithmic distance and can be reused for near moves.
- **Orbit limits:** 0.38 to 1.5 times the framed distance, no panning (`CameraRig.tsx:19-21, 125-132`). Hence "people did not know it could be zoomed", and they could not reach a town.
- **Phones:** the lobby's panels hide the scene (`ui/useLayout.ts`, `useSceneInView`), and in play a sheet covers about half. A trip there must fold the sheet or wait.
- **Reduced motion** jumps everywhere today (`settle`, line 89; the reel, line 81). For the globe that would be a cut. A slow blend between two still pictures is the honest version.

**Time.** A trip is 6 to 8 s each way. The server waits only for dice and pieces, from `content/timing.json`; a bot answers 4 s after that and a turn lasts 3 minutes (`backend/internal/room/timings.go:37-41`). So others may play while somebody is away. The trip must be the player's own, end at once with a press, and never hold up the table. For everybody else, a glow on the globe or the town is enough.

**The globe today** (`scene/globe`): drifts, then turns to a place and lights a tall pin with its name, when a card has a place or a dream, or a space is tapped (`useFocus.ts:12-32`). Places are gathered into bronze pins (`globeMath.ts:29-38`), with a picture of 82 to 398 KB by level. `placeVector` and `facing` are ready for the trip. The turn towards the place is the natural beginning of the zoom, and `useFocus` already knows where to go. The brief forbids a marker during the trip, so the pin must fade first.

## 10. Guards: tests and budgets

| Guard | Limit |
|---|---|
| `models/models.test.ts:10, 27` | Dream 25,000 triangles (9,000 Low), in a 3 by 3 plot, 2.2 high; house 15,000 (5,000); marker 250 |
| `environment/shore.test.ts:20` | Shore under 9,000 triangles, and over 300 away |
| `models/landmarks/plainBill.test.ts`, `board/plainBill.test.ts` | Pillar box 2,500 triangles; clear of globe and dice |
| `camera/framing.test.ts` | Views, icons, dreams, phones (section 4) |
| `cinematic/shadowFit.test.ts`, `reel/shots.test.ts` | Section 4 |
| `pace/pace.test.ts`, `pace/whoMoves.test.ts` | Pace; each mover says so |
| `settings/settings.test.ts`, `resolution.test.ts`, `chip.test.tsx` | Levels, pixel and sample budgets |
| `board/finestShaders.test.ts`, `cinematic/contactShadow.test.ts` | Notice when three.js renames what a shader changes |
| `models/dreams/load/*.test.ts` | Every dream has a model and a lobby picture |
| `net/happenings.test.ts`, `backend/internal/game/happenings_test.go`, `mine_test.go` | Once each, right plot and shot; private things stay private |
| `backend/internal/server/static_test.go` | Caching and types |
| `reel/*.test.ts`, `backend/internal/game/reel_test.go` | The reel shows what the rules do |
| `npm run smoke` | A whole game on Low, still, in software, **failing on any console error** (`frontend/tools/smoke.mjs:49-55`). A world file that fails must fail quietly |

**No guard exists** for download size, time to the first picture, frame time, draw calls or graphics memory. The owner's two demands, "as fast as today" and "smooth", rest on these. Add first: a size budget for the board's files and for each place, triangle budgets for towns, and a measured start and trip on this laptop, before and after. **Today's start time was not measured here**, as simulations were running.

