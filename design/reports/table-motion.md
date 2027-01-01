# table-motion: movement and sound on the table

Branch `claude/table-motion`, from `claude/table-2` (68ae3dd6). All of part P.

**Not quite finished: one job of Check, `world`, has still to pass** on the last commit of code, `f7279d7d6e4535e9e05301ea205c035cb4a52708`. In the [first run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53132949305) the browsers took all of its 20 minutes to download, so none of its tests ran. It is being [run again](https://github.com/sir-flynn/to-good-wealth/actions/runs/53136240512), and this paragraph changes when it has. Every other job was green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`, as known and with the same 80.4% and 81.1%.

## For the owner to decide

1. **The curve of the rules is quick at its start.** With `cubic-bezier(.2,.8,.2,1)` a card has gone half its way after some 40 ms, so what is seen is mostly a thing that settles. I kept to it for everything, the stamp too, though a stamp that gathers speed would feel heavier.
2. **Whoever asks their system for less motion now has *Reduce motion* on each time the game opens**, also if they turned it off in the game before. The task says that both count. It calms the pieces and the camera too. Before, what was kept in the game won.

## 1. What moves

| | How | ms |
|---|---|---|
| **A card is dealt** | From the side of the board, 24px and 2 degrees. Somebody else's small card and a card that was asked for come the same way | 320 |
| **It goes** | Into its thing after a yes, off the right edge after a no, and down when a phone puts it away | 280 |
| **The next card** | Comes 140 after the one before has begun to go | |
| **The chosen answer** | Is filled with plum, and goes with its card | 160 |
| **Things** | Slide down as a card comes, with their slips, and up as it goes | 220 |
| **A slip** | Rises from behind its thing, the next 180 later. The figure changes as it stops. One that has run its time sinks | 260, 200 |
| **A sheet** | Grows out of what was pressed, and goes back into it | 300, 220 |
| **The lower half of a deal** | Folds over from its upper edge, both ways | 240 |
| **A stamp** | Comes down once on the card | 180 |
| **Payday** | Up to four strips with what came in go into the book | 700 |
| **Something bought** | Its card shrinks into the keys, or the book in The Good Life, with a brass key on it | 280 |
| **Somebody wants a key** | It is lifted by 8px, and stays so while the card is there | 220 |
| **The dice** | Leave their block for the board, where the real ones fall | 320 |
| **The turn passes** | The line goes along the place cards to the next, on phones too | 240 |
| **Out of The Grind** | The welcome, the keys into the book, the picture to the front, the plate | 1600 in all |
| **A dream is won** | Its picture is lifted and set down | 500 |

- **Nothing waits for it.** Each change is on the page at once, and only then moved from where it was. What has gone is a copy that nobody can press or hear.
- **A press or a key ends all of it.** What the finger is on stands still until it has gone, so that the press lands. An early press on a card that is still coming is tried at three moments.
- **Less motion**, by the setting or by the system: cards and sheets fade in 120, the new table out of The Grind in 200, and all else is simply there. One rule in `tokens.css` does this for every style of the page, in place of one in each of seven files.
- **A page in the background** begins nothing and keeps nothing. Many messages at once leave no more to move than the last of them.

## 2. Sound

No new files. Three cues went by times of their own and go by what is seen now, from the same numbers (`ui/table/times.ts`):
- **The stamp** was heard 1.2 seconds after the yes, and is heard as it lands, after 0.34.
- **Money** is heard as the figure changes.
- **A card that follows another** is heard as it comes.

Payday's strips are silent, since the till has just rung. `money-count` would suit them, but it lasts 1.2 seconds and they take 0.7. **I could not listen to any of it here.**

## 3. How it was looked at

- **`npm run table -- --motion` is new**, and runs at the end of `npm run table`, so in Check too. It changes a made-up game in 22 ways at 1366x768, 390x844 and 844x390, with and without movement, and holds the clock still. It fails when anything but `transform` and `opacity` moves, when something takes too long or stays behind, when less motion moves anything, and when a press is lost. With `TABLE_PICTURES` it draws the frames side by side. In a few frames of a sheet that closes the picture is paler than the page is.
- **Mended after looking at the frames:** slips that hung in the air while their thing slid away; a book that jumped when a slip came; an old figure in the wrong place on a phone; a leaving card that lay under what came after it; things that waited for a card to be gone before they came up.
- **Mended after Check:** the copy of a sheet was `inert`, which the journeys take for a table out of reach.
- **Whole games to the podium with movement on** against a bot, here in Chromium at 1366x768 and 844x390, and upright in Check in three browsers.
- **All moments at all 13 sizes with the keyboard:** 5,079 pictures without a fault. That was before the last small changes to how things are layered, which Check has drawn since.

**Not looked at:** a real phone, a real graphics card, a real screen reader. Long names were only drawn standing still.

## 4. Figures

**Long frames in a real game** (longer than 50 ms, software drawing, 40 to 50 seconds of play each, so only a rough guide):

| | Before, a minute | Now, a minute |
|---|---|---|
| 1366x768 | 326 | 272 |
| 390x664, twice | 30 and 34 | 31 and 22 |

So there are no more than before. **But it is not free:** on a processor slowed to a quarter, the step in which a card comes takes 58 ms where it took 40, and most others 5 to 20 more. That was measured without the board, as the middle of six. A slow phone can notice it once for each card.

`npm run measure` counts no long frames. At Low, three starts of each: the board appears after 1.2 seconds in both builds, in 43 calls a picture where it was 41.

**Weight**, gzipped:

| | Before | Now | Limit |
|---|---|---|---|
| The table | 141.4 KB | 142.0 | 142.2, not moved |
| What moves | | **4.3** | 4.6, **new line** |
| The cards | 27.3 | 27.3 | 28.5, not moved |
| The first page | 125.6 | 125.7 | 133.2, not moved |

**Plainly:** it adds 5 KB to a game, and the table stays under its limit because what moves is a download of its own. If that fails to come, everything is there without it, which I tried with the made-up game.

## 5. Files of others that I touched

- **Hooks for what moves**, a line or two each: `Layout`, `Table`, `Thing`, `Slip`, `Seat`, `DiceBlock`, the faces, `Payday`, `outing`, `PassportStamp`, `DealCard`, `useDialog`.
- **`Seat`**: the line under whoever plays is an element of its own, on phones too.
- **`Dealt.tsx`**: `Lying` has an effect now. M makes it a plain group, so the two meet there: keep `motion.opens` with whatever element it becomes.
- **`App.tsx`** puts `data-calm` on the page, and `settings/store.ts` asks the system as well, with a test.
- **Less motion** went out of `CourseBar`, `ProgressBar`, `QuartersPage`, `Finale`, `Count`, `Podium` and the settings. Two bars that grew by `width` are there at once.
- **`botGame.mjs`** waits until a sheet has opened before it measures whether it fits. It asks for no less.
- **`owners.mjs`** has a line for P, and the README one for the tool.

## 6. Left

- **Fresh start:** the rules have keys and shares slide off the table. Nothing tells the page apart from any other change there, and M is changing what is sent about it.
- **For O:** the film has none of this, as `Movement` hangs on `Layout`. With the real table it comes by itself.
- **For Q:** the finale keeps its own times, as the rules say, and two backgrounds there still change colour slowly.
