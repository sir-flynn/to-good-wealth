# table-n: the board's side

Branch `claude/table-n`, from `claude/table` at `0104f7f9`. Everything of N is on paper and keeps clear by the table's own `cover`. Two buttons of B-Bay are not on the strip yet, as that file is A's: **section 3 has the patch, for whoever joins.**

## 1. Done

- **Towns.** At somebody's town there is the same paper strip as in the bay: whose it is, that it is your turn, how to look, *Back to the board*. At rest it is one button beside the way to the bay. A keyboard goes from the one to the other.
- **The whole bay.** Each dream has its name and whose it is, and each town its owner's name. Each is a button, for a hand or the keyboard. Where two would lie on each other, or one under the table, your own comes first and another is left out; what it names can still be pressed. A phone on its side with a card out has no names, as the buttons need all the room that is left. *Look round the world* is in view there for everybody, and no longer only for a keyboard.
- **Flights.** One paper strip along the bottom edge, with one solid button: *Back to the board*, or *Take your turn* when it has come.
- **The still picture** is a postcard over the board with the game going on beside it. Where the board has no room for one, it is opened like any other thing.
- **The newspaper.** Headlines are paper with a mark until they have been opened, and again when there is other news. Opened, it is one column under its corner.
- *Look round the world* and the map credits are sheets like the others. What is offered, or being made ready, stands on paper in the line at the foot of the board, and at the top of it on an upright phone.
- **No picture of the board.** The board in lines stands in, with everybody's piece. The words on what is wrong stay above it.
- The first hint is a slip. `--column`, `--lines` and `--town-bar` are read by nothing of N any more. The celebrations and honours never used them, and were left as they were.

## 2. What differs from the drawings, and why

- **B-Bay has *Your town* and *Look round the world* on the strip.** Here your town is its name in the bay, and the world a button just above the strip. See section 3.
- The names in the bay stand on dusk and not on the bare picture, where the real water and grass would make them too pale.
- No other screen of N was drawn: they follow the rules and the sheets of wave 1. The owner has not seen the postcard, the newspaper, the strip of a flight or the board in lines.
- The rules want a strip for "the picture has stopped". The line stands under the board in lines instead, as a strip would take the dice away.

## 3. For whoever joins

1. **The patch below** puts the two buttons on the strip, on laptops. Tried in a copy: types, and the moments of the bay at 1366x768, 1024x768, 960x560 and 390x664. It was not played. With it, leave `data-shown` off the door in `WorldPanels.tsx` on a laptop, or the way to the world is there twice.
2. **`Cover.tsx`** (A) still sets `--lines` and `--town-bar`. Nothing reads them: they can go.
3. **On its side a phone shows the bay and a town half under the strip**, as the strip lies at the top and `places.ts` still says `top: 52`. It should say 116 while there is a strip. The names already keep clear of it.
4. **On a phone with a lost line** `Notices` (M) lies over *Your town*, which is out of use just then. It goes when M puts the notice on the table's edge. My moment for it is drawn at the sizes of a laptop alone, and says so: put the phones back when M is in.
5. When a card has all of an upright phone's board, a journey being made ready is only read out. *See the board* brings its button back.
6. The board in lines is drawn by `TownBar`, as that is always at the foot of the board. On an upright phone with a card out, or on one on its side beside the small card, there is no room for it.

```diff
diff --git a/frontend/src/ui/table/Edge.tsx b/frontend/src/ui/table/Edge.tsx
index eb5065ba..000744e1 100644
--- a/frontend/src/ui/table/Edge.tsx
+++ b/frontend/src/ui/table/Edge.tsx
@@ -3,6 +3,9 @@ import { audio } from '../../audio'
 import type { GameState, Player } from '../../net/protocol'
 import { useMyMove } from '../../net/store'
 import { useBoard } from '../../scene/store'
+import { useGuide, visitTown } from '../../scene/town/guide'
+import { choose } from '../../scene/world/away'
+import { useDoor } from '../../scene/world/useWay'
 import { BayButton, lookRound } from '../common/BayButton'
 import { Button } from '../common/Button'
 import { Icon } from '../common/Icon'
@@ -16,10 +19,12 @@ import { Strip } from './Strip'
 import { fromTop, usePlaces } from './usePlaces'
 
 /** On the edge of the table while the camera is at the whole bay, a dream or the house: what is in view, and the way back. */
-export function BayStrip({ state }: { state: GameState }) {
+export function BayStrip({ state, me }: { state: GameState; me: Player }) {
   const wide = useBoard((board) => board.wide)
   const dream = useBoard(({ viewing }) => state.dreams.find(({ id }) => id === viewing?.dreamId)?.name)
   const { places: { form } } = usePlaces()
+  const towns = useGuide(({ open, toCome }) => open || toCome)
+  const beyond = useDoor()
   const needed = useMyMove()
   const ref = useRef<HTMLButtonElement>(null)
   // whoever pressed the way here with the keyboard has lost it, as it has gone with the dice
@@ -28,7 +33,11 @@ export function BayStrip({ state }: { state: GameState }) {
     return () => { setTimeout(() => { if (document.activeElement === document.body) (document.getElementById(MOVE_PANEL) ? toMove() : document.querySelector<HTMLElement>('[data-bay] button')?.focus({ preventScroll: true })) }) }
   }, [])
   return (
-    <div className={styles.line}><Strip actions={<Button ref={ref} primary onClick={() => lookRound(true)}>Back to the board</Button>}>
+    <div className={styles.line}><Strip actions={<>
+      {wide && form === 'laptop' && towns && <Button onClick={() => visitTown(me.id)}>Your town</Button>}
+      {wide && form === 'laptop' && beyond && <Button onClick={() => choose(true)}>Look round the world</Button>}
+      <Button ref={ref} primary onClick={() => lookRound(true)}>Back to the board</Button>
+    </>}>
       {wide ? 'The whole bay.' : dream ? `${dream}.` : 'The house.'}{needed && (form === 'laptop' ? ' It is your turn at the table.' : ' It is your turn.')}
       {form === 'laptop' && <span className={styles.how}>{wide ? 'Press a dream or a town to go there. Drag to look round.' : 'Drag to look round.'}</span>}
     </Strip></div>
diff --git a/frontend/src/ui/table/Layout.tsx b/frontend/src/ui/table/Layout.tsx
index 14411346..119baf23 100644
--- a/frontend/src/ui/table/Layout.tsx
+++ b/frontend/src/ui/table/Layout.tsx
@@ -119,7 +119,7 @@ export function TableLayout({ state, me, moving, open }: LayoutProps) {
         const { nameOf, Shown } = FACES[name]
         return <Thing key={name} thing={name} name={nameOf(told, me)} slips={[...(plain[name] ?? []), ...slips[name]]} onOpen={() => open(OPENS[name])}>{(lies) => <Shown state={told} me={me} lies={lies} />}</Thing>
       })}
-      strip={hides ? <FoldedStrip waits={waitsIn(move)} paused={Boolean(state.pause?.on)} onShow={fold} /> : strip && (town ? <TownStrip state={state} me={me} /> : <BayStrip state={state} />)}
+      strip={hides ? <FoldedStrip waits={waitsIn(move)} paused={Boolean(state.pause?.on)} onShow={fold} /> : strip && (town ? <TownStrip state={state} me={me} /> : <BayStrip state={state} me={me} />)}
       seats={<Seats state={told} me={me} slips={slips.seats} onOpen={openSeat} />}
       corner={<><Brand /><Flag state={told} me={me} open={open} /><Corner open={open} /></>}
       board={<Beside state={state} me={me} open={open} beside={beside} high={dealt || bare ? 0 : height.stands} onNews={setNews} fold={upright && !strip ? { folded: !dealt && bare, onFold: fold } : null} />}
```

## 4. Looked at

- **The moments of N**, 32 of them in 409 pictures, at 13 sizes but for the one named above, clean with `--keys`. The last run of all pieces here had 2,446 pictures and no fault, before the last mend; Check has run it again since.
- **Whole games against bots** with the real board at 1366x768, 1920x1080, 390x844 and 844x390, and between phones at 390x664 and 844x390. These tools play through and press what they need; they do not judge looks.
- **By eye, in the real game:** the whole bay at 1366x768, 1920x1080, 390x844, 390x664 and 844x390, a town and a dream looked at closely, a flight to the invented land, and a browser without WebGL. The bay on a laptop comes close to B-Bay. Weakest is a phone on its side, where there are 110 pixels of bay and room for two or three names.
- `towns:table` and `world:journeys` pass. I did not take a town away to see `towns:table` fail, but the tool is as it was.
- Not tried: a real phone, a real screen reader, a graphics card.

**A fault that Check found and my own games had not:** with a card out on a phone on its side, the names of the bay lay under two rows of buttons. I brought it about here with a pause while the bay was open, mended it, and the same pause is clean at three sizes.

**Check on `ea01d10c`, the last commit but for this report: every job passes but `TestEveryOtherRace`** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53110491973)), which was known, with the same 80.4% and 81.1%. Pictures of all moments are in its artifact `pictures-chromium`, under `table`, for 3 days.

## 5. Weight

| Gzipped | Before | Now | Limit |
|---|---|---|---|
| The board | 408.4 KB | 408.9 | 461.7 |
| The table | 137.9 | **139.7** | 142.2 |
| The world | 87.8 | 87.8 | 120 |
| The towns | 87.6 | 87.6 | 90 |
| The first page | 124.2 | 124.3 | 133.2 |

**The table has grown by 1.8 KB, and the plan wants it to shrink.** N had few old parts to take away: three style sheets, and the rules for the old columns. 2.5 KB are left under the limit for everybody who joins after this.

## 6. Left

- The two buttons on the strip, and points 2 to 4 of section 3.
- When a graphics card gives up in the middle of a game, the last picture stays and nothing is said, as before. Only a board that never came has the lines in its place.
- In the whole bay, Tab comes to the names before the table. The rules want the board last, but the names lie in the page with the board, which comes first.
