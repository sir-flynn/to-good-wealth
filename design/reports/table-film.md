# table-film: the film on the table

Branch `claude/table-film`, from `claude/table-2` (68ae3dd6). All of part O is done.

**Check on the last commit of code, `371e0cfa5897c46d596d250bacfe54dd1380ccef`: every job is green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`**, as known and with the same 80.4% and 81.1% ([run 53131087926](https://github.com/sir-flynn/to-good-wealth/actions/runs/53131087926)). This report is the only thing after that commit.

## For the owner to decide

1. **The times in the film were moved about.** The last scene went by at 150 to 230 ms a word, with a story on the table for 1.8 seconds. It has 2.5 seconds more now, and payday 0.4. That came from the castle, the first roll, the timeshare (5.4 seconds to answer, where it had 6), the welcome, and the purchase. The whole stays within the test's 77 seconds.
2. **The table is at 142.1 KB of 142.2.** See *Weight*: whoever joins the three parts has next to nothing to spare.

## 1. What is done

- **The film has the table of a game:** the same `Table`, things, dice, cards and emblems, where a game has them at any size. Place cards, flag and envelope are left out, as the words and the buttons stand there.
- **The things stay when a card goes.** Before, card and money went together, so nobody saw what a deal did. Now £60,000 comes into the bank book, £88,000 leaves it, and the passport says 2 of 10.
- **A change of cash is told only where it is the whole of what has changed.** Otherwise "Repaid Credit card" and the like stuck out of the book after turns that nobody had seen.
- **While nobody anywhere can pay, the newspaper says so,** as in a game.
- **The last words are a card,** where any other would be.
- **Things only look like themselves.** Nothing on the table opens in the film, so they are no buttons there, for a keyboard or a screen reader either.
- **Back and Next,** for whoever wants less motion, stand beside the sound and *Close* at every size.
- **A slow line:** the film waits for a card that is not there yet, and up to 20 seconds for the board (it was 9), and says *Setting the scene…* meanwhile.

**Mended on the way:** in some windows (1366x650, 2560x1080) the whole bay was a speck. `frame()` finds no distance for a view so low, and swings between two. The film now keeps to a least distance in that shot. `frame()` itself is as it was.

**No moment was recorded again, and no words changed.** `moments.json` is as its tool wrote it.

## 2. What went

`film.css`, the film's rules in `Alike`, `DealCard` and `ChooseStage`, `ui/layouts`, `ActionPanel`, `RollStage`, `RollButtons`, `InReel`, `TurnNews`, `useTurnNews`, `EscapeNote`, `MoneyButton`, `PassportButton`, `useCover` and `WinScreen.module.css`.

With them went what only those drew: `Stage`, `CarNote`, `CourtNews`, `FameNews`, `HobbyNote`, `InvestorNews`, `LetterNews`, `CashNote`, `HotelNews`, `PartnerNews`, `RowNews`, `WorldNews`, `HiddenLine`, `MinistryNews`, `TaxLine`, `TurnoverLine`, `VATNews`, `ArrivalSummary`, and `barOf`, `raceOf` and `headlineOf`. About 1,050 lines fewer in all.

`ActionPanel.module.css` stays under its old name, since `MoveCard` and `MoveParts` use it and others work there now.

### Tests

Some twenty files drew a move through `ActionPanel` or `RollStage`. They draw `TheMove` now (`ui/turn/testMove.tsx`): the move, the dice, and the whole words of every slip. Most ask the same as before. **These ask something else, or went:**

- `turnNews.test` held that news over three is folded away. Nothing folds on the table, so it holds now that none is left out, and what comes first. *Keeps advice for a turn with less to read* went from it; `homes.test` holds that there is one piece of advice, and none beside something to settle.
- *Finish early* is looked for behind the flag, as a calm turn has nothing by the dice.
- The long explanation of a second turn is not looked for; the short one is.
- *Go and look* at what a dream did is looked for in the card of the news and not on the turn itself. *See what you own* in the welcome is not looked for, as the welcome of a game has no such button.
- The usual aim of a turn is still told beside fame, but only in the name of its thing. The test holds that it does not stick out.
- `homes.test` compared the slips with the film's card. It compares them with the move on the table.
- The tests of `barOf` and `headlineOf` went with them. The one of `raceOf` holds the two sums that are left.

New: `Scene.test.tsx` (every beat has on the table what it is about), three more windows and the safe edges in `shots.test.ts`, and `tools/table/moments/o.tsx`.

## 3. Files of others that I touched

- `Thing`, `Headline`, `WorldLine`: `onOpen` may be left out.
- `Faces.module.css`: *Reputation 40* was cut on an upright phone when the plate is one line high. That is so in a game too.
- `Throw`, `BeforeRoll`, `Decision`, `Decisions`, `PassedNote`, `MissedNote`, `stages/roll`, `PaperCard`: only what asked whether they were in the film.
- `owners.mjs`, the plan (a new section 14) and the README of the frontend.

## 4. Weight

| Gzipped | Before | Now | Limit |
|---|---|---|---|
| The table | 141.4 KB | **142.1** | 142.2, not moved |
| The cards | 27.3 | 27.1 | 28.5 |
| The film's own | 33.2 | 27.7 | none |
| The first page | 125.6 | 125.7 | 133.2 |

**There is not more in the table, but it is cut up differently.** The film no longer asks for the balance sheet, so the build puts that in small files of their own, which compress less well. I tried it with the film asking for them: 141.1 KB. I did not keep that, as it is there only to please the scales.

## 5. Looked at

In Chromium, drawn in software, with the real board:

- **Every line with less motion** at 1366x768, 1366x650, 2560x1080, 390x844, 390x664, 360x640, 320x568, 844x390 and 667x375.
- **In its own time** from beginning to end at 1366x768, 390x844 and 844x390.
- **By touch:** buying, leaving and haggling over the timeshare. By keyboard: Tab, the arrows, Escape, the rules from the last card, *Watch again*.
- **On a line of 60 KB a second,** at 390x664: the words after 39 seconds and the board after about 50, for which the film waits now. The castle itself came later than its own scene, so the first picture is bare water there. No card was missing.
- **`npm run table -- --keys "o "`:** every beat at 13 sizes, 858 pictures, no fault.
- **`npm run smoke`** passed here, film and game.

**The weakest:** at 320x568 one line of a card's words is in view and the rest is scrolled to, which the film does not wait for. On a phone on its side the board beside a card is 296 wide. On upright phones the name of the restaurant touches the words above it. On low upright phones the bars under a price are left out, and their sums stay.

**Not looked at:** no real phone, no real screen reader, no real graphics card. Firefox and WebKit only through Check.

## 6. Left

- **The castle on a slow line.** To wait for it the film would have to be told by the board when a dream has come (`DreamPlots`), which nobody says today. I left the board alone.
- **P:** nothing in the film moves but its camera and the fading of the table. It draws the same parts as a game, so movement put there should show in the film too; the film lays a card by itself (`reel/Table.tsx`), so look at it once.
- **Q:** the name of `ActionPanel.module.css`; `covered` in the store, which only `Cover` sets now.
