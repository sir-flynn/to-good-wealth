# table-h: slips, and what can be settled before a roll

Branch `claude/table-h`, from `claude/table` at `0104f7f9`. Check is green on `0b74396e` but for `TestEveryOtherRace`, as before me and with the same figures: 80.4% for the short race of two without the running start, 81.1% for the normal one ([run 53118028042](https://github.com/sir-flynn/to-good-wealth/actions/runs/53118028042)). This report is the only thing after that commit.

## Done

- **A calm turn has no card.** Things, slips and dice, as in B-Turn, B-PhoneTurn, B-GrindPhone and B-TurnSide. `npm run table` holds the calm turn to three of these drawings.
- **Every line of the old turn has a home**: `logic/slips/homes.ts` has one entry for each of the 56, with its thing, its words for a laptop and for a phone, and its whole words. A missing one does not build. `homes.test.tsx` plays a turn for each and finds the same words on the reel's card and on the table.
- **What is the same on most turns is quiet**: tax to come, turnover, what a hobby costs, the shares held, a contract. It is in the name of its thing and in its page, and does not stick out.
- **What can be settled lies on slips by the dice**, and a press deals its card: paper with a roofline, in the place of any card. Cover, rate, hotel, hobby, partner, late return, VAT, dream, case, grounds, present, a part of a landmark, letters from the Ministry and the Cabinet Office. Escape, the corner or a press beside it closes a card and answers nothing.
- **"Read the news"** by the dice has the whole words of every slip that is cut short, by thing.
- **Welcome to The Good Life**, as in B-Escape, and *While you were away* are cards of their own.
- **Place cards** say who has escaped The Grind, has their dream, missed a turn or has a second one. They are given nothing private.

## What differs from the drawings, and why

1. **Slips to settle also lie by the dice.** The rules want a press on the thing to deal the card. What a thing opens is said in `Layout.tsx`, which is A's, so a press still opens its page. See *For whoever joins*, 1.
2. **On a phone the welcome and *While you were away* wait on a slip** and do not open by themselves, as they would lie over the bank book. On a laptop they lie open from the start, with the settings and the other things in reach beside them.
3. ***Carry on* is outlined** and not lamplight. The dice stay in the page, hidden, and `npm run table` counts them as the one solid button. The points for freedom and business in B-Escape are left out; they are on the place card.
4. **A case needs one press more** than in the rules, which deal it by itself: there is no room for three answers over the dice.
5. **Letters are on the bank book and the plate**, as the envelope has no room for a mark.
6. **What others finished or took** (a landmark, a quarter) is on the plate, as the flag has no slip.
7. **Advice has no *Got it*.** One piece a turn, last in order, and gone with the roll.
8. **No emblem** on the cards for presents, hobby, partner, hotel, tax and VAT. J, K and L have not drawn theirs, and a signpost in their place looked wrong. Court and welcome have one.
9. **Not told**: stamps, and things bought or sold, on slips of their own. The state does not say when a stamp came. The cash slip still names the latest change alone.

10. ***Finish early*** is behind the flag, as E has it, and by the dice only when something else lies there. That is a compromise: `phoneGame.mjs`, which is A's, looks for it there on a first turn. Once that tool opens the flag first, take `CallTime` out of `BeforeRoll.tsx`.

## For whoever joins

1. **A press on a thing that deals its card** needs one line in `Layout.tsx`, where `onOpen` is given: if `slips[name]` has one with a `mark`, open that card. The cards are in `Decisions.tsx`, by kind.
2. **Two rules in `BeforeRoll.module.css` stand in for changes to A's files** and should go: the frame always lays a small card by the dice, so mine hides it when it holds nothing, and the button to put it away with it. Better: `Layout` asks whether there is anything to lay. The same file hides the visible half of `DreamReady`, whose words are on a slip.
3. **On an upright phone** the buttons at the foot of the board do not know that a slip on the picture lifts the small card. I leave 32px free above it. `footPlace` should count from `aside`.
4. **`plainNews.ts`** still makes the slips for cash, a new report and *Ready to buy*. `homes.ts` leaves those three out, so nothing is said twice.
5. **`RollStage`, `TurnNews`, `useTurnNews`, `EscapeNote` and the small notes are for the reel alone** now, and no longer come with the table. They go with O.
6. **J:** `Evidence` stands on a dusk ground inside the paper (`OnDusk`), as its colours are still those of dusk. L's `LastBuys` too. Take `OnDusk` away when they are on paper.
7. **K:** the letter *The Ministry has a question* has type of 12.5px, and its button is solid beside the dice. I left it, and its card is not among my moments.
8. `LastBuys` and `Welcome` are fetched by themselves: on the last lap, and while a player is in The Grind.

## Weight

| Gzipped | Before | Now | Limit, not moved |
|---|---|---|---|
| The table | 137.9 KB | **142.1** | 142.2 |

**Only 0.1 KB is left, so the next piece that adds before it takes away is over.** I to N must take their old parts out as they go. About 2 KB of what I added are `PaperCard` and `Answers`, which every form uses and nobody used before. Some 3 KB more left the table to be fetched later: the welcome and the list of a last turn. The old parts of `RollStage` went out as well.

## Looked at

- `npm run table`: 33 moments of mine at 13 sizes. The whole tool, everybody's moments with it, is clean with `--keys`: 2,464 pictures.
- Real games with the 3D board against bots, drawn in software. Against bots to the podium at 1366x768, 1920x1080, 390x844 and 844x390; two people on a laptop (`smoke`, several times, as it goes differently by who begins); and phones with each other (`smoke:phones`). At 390x664 and 1366x768 I also played ordinary games for seven minutes, to some 80 turns and not to the end, and opened each card that came. Firefox and WebKit played in Check. After those bot games came small changes to the cards that open by themselves; 1920x1080 and 1366x768 were played again after most of them, 390x844 and 844x390 by Check.
- Compared with B-Turn, B-PhoneTurn, B-GrindPhone, B-TurnSide and B-Escape side by side.
- **Found only in real games, and mended:** a letter from the Ministry was bare text over the board, the welcome shut the bank book on a phone and the settings on a laptop, and the vote to finish early could not be reached by the phones' tool.
- **Weakest:** with seven things to settle, a phone shows three or four and the rest is scrolled to. A case at 1366x768 shows part of its evidence over the three answers.

## Not done, or not known

- No real phone and no real screen reader.
- A card that lies open by itself is a `<dialog>` with the role of a group, so that the tools and the board's keys treat it as open. That is not quite what the standard allows.
- The pictures of the four main sizes are in Check's artifact `pictures-chromium`, by the tool. I did not fetch it back.
- Nothing moves yet; that is P's.
