# board-mend: what the reviews of the new board left to do

Branch `claude/board-mend`, from `claude/board-layout`. Page only.

## Done

1. **Windows.** The builder is `scene/board/buildCauseways.ts`. `src/fileNames.test.ts` fails when two files of code in one folder differ only in capitals or in how they end.
2. **No jumps.** The controls have limits only while a hand holds the picture, always wide enough for where the camera is at that moment. `CameraRig.test.tsx` runs the real rig and the real controls together, picture by picture, for all twenty changes between near, wide, a dream, a town and a journey, in three windows. The old rig fails 33 of its tests.
3. **A drag that ends a look round keeps its angle.** Once let go, the camera eases in to the usual distance of the near view, at that angle. It does not stay as far out as the wide view was, since the board would be tiny for the rest of the game.
4. **Phones held upright.** The sheet folds while the wide view is on. Both "Back to the board" and "Show the move" ("Show the pause") bring it back, and so does anything new that waits for the player. A hand's zoom is eased when the sheet opens or folds, where it used to jump.
5. **Shaders of the dreams.** `ShaderWarmth` prepares them on a plinth that is never drawn, for a close look and for a distant one.
6. **Causeways** are laid in the worker of the dreams. The board waits for them as it does for its pictures, on loading and on a change of level, so nothing is seen without them. Where there is no worker they are laid on the page. Ultra has the edges of High, and the test holds `finest` to the same 62,000 triangles.
7. **`HighlightRing`** disposes of its geometry.
8. **Dreams in the worker.** The edge of the ground is read from what has been sculpted so far. Orders that nobody waits for are dropped before they are begun.
9. **`BayButton`** has its words only.
10. **`isWide()`** in `scene/store.ts`. See below.

Not asked for: on a phone on its side, a long card hid "Back to the board" while the wide view was on. The button now stays until it is pressed.

## Points that were not quite as described

- **8.** The model was not sculpted twice, only turned into a geometry twice. That and looking along its edge were a third of what the shore costs. The rest is the shore itself and the larger picture from above for its shade, and is still there.
- **4.** The sheet does not use the `folded` of `claude/journeys-in-play` for the wide view. There, `setOff` does nothing while `folded` is set, `useNeeded` takes it for being away, and coming home clears it, so no journey could begin from the wide view. The two meet in one line instead, below.

## For whoever joins this with `claude/journeys-in-play`

In `scene/world/useJourneys.ts`:

```ts
import { isWide, useBoard } from '../store'
// in around():
busy: moving.length > 0 || viewing !== null || isWide() || folded || still !== null,
```

In `ui/layouts/PortraitLayout.tsx`, where both branches change the same line:

```ts
const hidden = useAway((s) => s.folded) || wide || folded === moment
```

A moment still passes after the next round, so a player who stays in the wide view longer than that is not taken there by itself. Visits to towns that begin by themselves should ask `isWide()` too.

## Figures

Measured on the build machine, without a graphics card. The times are from Node and say how the two compare, not how long a player waits.

| What | Before | After |
|---|---|---|
| Largest step of the distance in one picture, wide to near, 1440 x 900 | 20.4 | under 1 |
| Clear height for the wide view with 500 px covered, 390 x 844 and 390 x 664 | 184 and 4 px | 524 and 344 px in the page |
| New dream shaders on the first flight to a dream, Medium | 1, in a task of 0.9 s | none |
| Triangles of the causeways on Ultra | 138,000 | the same as High, under 62,000 |
| Laying the causeways, High and Ultra | 0.11 s and 0.23 s, on the page | in the worker |
| One dream with its shore, high detail (73 ms without a shore) | 105 ms | 94 ms, and the same to the last corner |
| Eight dreams ordered at once, until the last is there, seven dropped after 50 ms | 574 ms, 8 made | 186 ms, 3 made |
| The board, gzipped, of 461.7 KB | 456.7 KB | 456.1 KB |

## Looked at

In Chromium, drawn in software, with a long name.

| What | How it looked |
|---|---|
| 390 x 844 and 390 x 664: near, wide, the opening, a pause, folded and unfolded | Good. The whole bay is clear of every panel |
| 390 x 664 with reduced motion and the keyboard | Good. The view changes at once, and the button keeps the focus |
| 844 x 390: near and wide beside a long card | The way back is there. It covers part of the house and the far dreams, as so little is clear |
| 1366 x 768 on Low and Medium: near, wide, a drag in the opening, a dream in the lobby | Good |
| Ultra: the castle in the reel, before and after, at 960 x 560 | No difference to be seen |

Not looked at: a whole game on High or Ultra, which is too slow without a graphics card, and Windows itself.

## State of the checks

- `npm run typecheck`, `npm test` (2,354 passed, 3 skipped as before), `npm run build` and `npm run budget` pass. No limit was raised and no test skipped or weakened.
- **Check does not pass** on the last commit of code, `62db053` (run 53010159088). `frontend`, `backend`, `infra` and `vulnerabilities` pass. The other two fail where they failed on `claude/board-layout`, whose report says so too:
  - `game`: `npm run smoke` gives up waiting for "The last lap". Its other steps pass. With that wait, and the later one for "What is Ada?", left out of a copy that was not kept, the whole game ran to the rematch here.
  - `simulations`: `TestANormalRace` with 3 players. No file of the backend was touched here.
- Neither was mended, as both belong to other tasks.

## Left

- Speed on a real graphics card, and the freeze on the first flight there.
- `ui/dream/DreamLifeNews.tsx` has the fault of point 9: it changes its words and sets `aria-pressed` too. It was not part of the task, and a test asks for it.
