# table-m: others, time and trouble

Branch `claude/table-m`, from `claude/table` at `0104f7f9`. Check is green on `86c69a3c`, in all three browsers, but for `TestEveryOtherRace`, which was red before ([run 53107441496](https://github.com/sir-flynn/to-good-wealth/actions/runs/53107441496)). This report is the only thing after that commit. The pictures of every moment are in that run's artifact `pictures-chromium`, kept for three days.

**One thing is not in the game yet.** The small card for somebody else's card is built, tested and has been played with, but the line that deals it stands in `stages/card.tsx`, which belongs to 0. So I have not changed it. Until whoever joins puts it in (section 3), a looker-on still sees the old card of dusk. Everything else here is in the game now.

## 1. What is done

- **Somebody else's turn** is a small card of paper, 304 wide on a laptop: about to roll, choosing, rolling, what was rolled. At its foot is a strip in their colour, which says who is waited for, and how long once time is short. If they have lost their line, gone quiet or taken long, it says that instead.
- **Somebody else's card** (`WatchCard`): picture, title, one sentence, one figure, and what came of it. It is built from a list by kind of card (`watched.ts`), so the body of a card, advice, what the seller would have taken, a snag and the signs of a scam stay with its player. Of a letter from the Ministry, true or forged, there is one and the same line. Of an adviser on tax, a business that has spent its VAT, and the man with a price for an honour, only that somebody came.
- **The last 20 seconds of a card:** the white roofline runs out and leaves a thin line, and at the foot stands "14 seconds left. Say nothing, and it is left." What silence does is taken from what the server does. No answer moves for it: the words take the edge under the answers. Nothing is red and nothing blinks. With less motion the roofline shortens every five seconds.
- **A screen reader** hears "20 seconds left" and "10 seconds left" once each, and only if it is that player's move.
- **Paused:** a paper card with the time and *Resume the game*, and a cloth over the things.
- **Asked to pause, a vote to finish early, gone quiet:** strips of plaster above the move, on every size.
- **Finish early** opens as a sheet of paper.
- **Connection lost** is a strip on the front edge of the table. What waits keeps its place and its ink, with a dashed edge. A move refused from an open sheet is now shown over that sheet. Before, the sheet hid it.
- **Somebody needs you**, at the foot of an open sheet, is plaster with a line of lamplight, like the other strips.

*Go to bed* and the choices in the settings already stood on paper, and needed nothing.

## 2. What differs from the drawings and the rules, and why

| Drawn or said | Made | Why |
|---|---|---|
| A line from the small card to their piece (B-Others) | Not there | The page does not know where a piece is on the screen. Only the scene does, which is N's. The space is outlined on the board as before |
| "Rafe is choosing" | So, while there is something to choose. Otherwise "Waiting for Rafe" | A bill that is paid, or an answer already given, leaves nothing to choose. A screen reader hears "Waiting for Rafe" each time |
| Connection lost at 128 from the bottom | On the last 26 pixels of a laptop, under the card when one is out, above the button on a phone, and under the place cards on its side | At 128 it lay over the names of the things |
| A question to the table on its edge | Above the move, as A has it | On the edge it lay over the figures of a card, and a vote can last a whole round |
| For a roll, the seconds on your place card | In the card beside the dice | `Seats.tsx` is A's |
| The time at the foot of the card (B-TimeSide, on its side) | As drawn there. On a laptop and upright it is one line under the answers | So that nothing moves under a thumb |

## 3. For the one who joins

**The door.** This is the patch I played with. The reel keeps its own card, and the last question stays with L, as it is asked of everybody.

```diff
--- a/frontend/src/ui/table/stages/card.tsx
+++ b/frontend/src/ui/table/stages/card.tsx
@@ -1,10 +1,15 @@
+import { useContext } from 'react'
 import { formOf } from '../../logic/formOf'
+import { WithDice } from '../../turn/RollStage'
+import { WatchCard } from '../../turn/WatchCard'
 import { FORMS } from '../forms'
 import type { StageProps } from './props'
 
-/** Any other card, in the form that suits it. */
+/** Any other card, in the form that suits it, or a small one of somebody else's. The reel has its own frame, and the last question is everybody's. */
 export function CardMoment({ state, me, act, busy, moment }: StageProps) {
+  const inReel = useContext(WithDice)
   if (!state.card) return null
+  if (!inReel && state.card.kind !== 'backing' && state.turnId !== me.id && !state.waiting.includes(me.id)) return <WatchCard card={state.card} state={state} />
   const Form = FORMS[formOf(state.card, state)]
   return <Form key={moment} card={state.card} state={state} me={me} act={act} busy={busy} />
 }
```

With it all tests pass, and so did `smoke`, `smoke:bots` and `smoke:phones` in Chromium, on this machine. After the last small commit I played `smoke:bots` again with it, on the laptop and upright.

- **K:** `stages/letter.tsx` is the door for letters, and is yours. `watchedCard` has the neutral line if you want the same words. If the server sends less of a letter, this card needs only `kind` and `from`.
- **`tools/table/measure.mjs`** takes a question above a card *on paper* for an answer outside its card, and so will fail for any own form with a vote above it. It should look only at buttons inside the `article`. That file is 0's. My two moments of this use today's card of dusk, and not on a phone on its side, where that card is too full. On paper I looked at it by eye at 1366x768, 390x664 and 844x390, and it fits.
- **Dead now:** the two rules for `[role='alert']` in `Hud.module.css`. The watching half of `CardStage` goes with the door and the new forms.
- **H:** what stands beside a small card (`PassedNote`, `MissedNote`) gets a dusk ground from `SmallCard.module.css` until it is a slip.
- **Pictures on the cards** are mostly the plain sign until I to L have drawn theirs.

## 4. Weight, gzipped

| | Before | Now | With the door | Limit |
|---|---|---|---|---|
| The table | 137.9 KB | 141.4 | **143.8, which is 1.6 over** | 142.2 |
| The first page | 124.2 | 124.8 | not weighed | 133.2 |

**So the door can only go in once an old card has gone out.** `CardStage` and what hangs from it is the obvious one. Part of what I add is shared parts of 0 that no form had used until now (`PaperCard`, `Answers`, `Figures`, the emblems), which H to L would bring otherwise. I have not weighed that part by itself. No limit was touched.

## 5. Looked at

- `npm run table`: my moments at all 13 sizes, 477 pictures, clean, with the keyboard too. All 2,447 pictures of everybody's were clean without the keyboard on my last commit but one, and Check goes through them with it.
- Real games with the 3D board and three bots, with the door in: about three minutes each at 1366x768, 1920x1080, 390x844, 390x664 and 844x390, with motion on. Whole games to the podium at 1366x768, 390x844 and 844x390.
- How it looks: the small card is plainly of one family with the sheets, and whose turn it is can be told from the colour alone. The weakest is its picture, which is the same sign for most cards.

## 6. Not done, or not known

- No whole game to the podium at 1920x1080 or 390x664 with the small card.
- The last 20 seconds and a lost line were looked at in made-up moments, not caught in a picture of a real game. The smokes do cut the line.
- On a phone on its side under 740 wide, a lost line lies over the corner of a story, which has the whole width there.
- A refusal shown over an open sheet cannot be pressed away, as the browser shuts off all but the sheet. It goes by itself after 8 seconds, and a screen reader may miss it.
- No real phone and no real screen reader was tried.
- `TestEveryOtherRace` is red as it was before me: 80.4% for the short race of two without the running start and 81.1% for the normal one, where 80% is the most. I changed nothing on the server.
