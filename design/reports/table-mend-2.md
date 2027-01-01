# table-mend-2: mended after two reviews

Branch `claude/table-mend-2`, from `claude/table-2` at `68ae3dd6`. All fifteen points of M are done, and what H left. **Check on the last commit of code, `546f80c4`: every job is green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`**, with the same 80.4% and 81.1% ([run 53134569322](https://github.com/sir-flynn/to-good-wealth/actions/runs/53134569322)). This report is the only thing after that commit.

**One run before it failed in WebKit**, and I could only reason about why: in the game between phones the help sheet went away while the phone was turned. The line had just been cut, as the test does, and a part of the towns failed to load. The page reloads itself after that, which takes an open sheet along. The next run passed, with nothing changed there, so it may come again.

## For the owner to know, or to decide

1. **The others are now sent less than the log and the cards told them before**, and some of it nobody had asked to hide by name: what somebody had to borrow on a roll, whether a survey was had, what a stranger turned out to be and paid back, who it is that somebody is seeing (until they marry), and what a seller would have taken. The page did not show these on the card, and the log gave them away.
2. **What the Ministry writes is one line for all, whatever it is.** So the others also see a line when somebody in The Good Life is asked about something hidden. It looks like any other, but nobody out there is written to for nothing, so a sharp player may wonder.
3. **Not mended, as it is another rule:** `Ground.win` says what suing somebody would bring, and is half where they have cover. Whoever may sue can see that from it. A figure before cover would promise them too much.
4. What cannot be hidden: everybody's cash is public, so a sum that leaves it after a letter can be seen, though not what it was for. A check or an answer also gives its player more time, which moves the clock that all can see. It moves alike for a false letter and a real one.

## What others are sent

| | What was done | Held by |
|---|---|---|
| 1 | `Public`, a card by its kind, the roll, a happening, a line of the log, a case and the event in the world are lists of what is allowed. A kind of card that nobody has thought of goes out as `sealed` | The marker test over a filled `State`, and over a filled `Card` for each kind. Whatever is added to any type inside them fails until somebody lists it |
| 2 | `freshStart` tells the others what was sold, what they begin with and as what. The whole roll is in `Private.roll` | `TestOfAFreshStart…` |
| 3 | One rule, `Card.sealed`, mirrored by `isSealed` in the page: the seal, VAT, and the man with a price for an honour. The others get an id, the kind `sealed`, and `from` for a letter. Whatever he was told, the log says "had a visitor" | `TestWhoeverComesInPrivateStaysPrivate`, before and after every answer |
| 4 | The line comes with the letter (`tellOfLetter`, from the one place where letters are filed). Nothing is public afterwards. A private line takes no number and pushes no public one out, a policy or a loan takes no number either, and `Legacy.saved` leaves letters out | `TestNothingIsToldOfWhatIsDoneAboutALetter`: every answer to six kinds of letter, checked first or not, leaves card, log, board, legacy and the next number as they were |
| 5 | The log as asked, and `docs/RULES.md` has a part *What everybody is told*. `Suit.lose` is before any cover for the others, and the line about the cover is its owner's. Why the world cost somebody half told of their insurance or their rate, and is theirs now | One case for each, and six whole games read line by line |
| 6 | `answer` has `card`, which `useAction` adds from what is drawn. Without it all goes as before | `TestAnAnswerIsForItsOwnCard`, `useAction.test` |

No die falls otherwise: the reel was written again by its tool and only numbers of things in it changed. `tax-late`, `tax-paid` and `vat-registered` are no happenings any more, as they were never sent to anybody.

**One test was asked something else:** the log on the server may now hold more lines than before, as private ones are counted apart. The limit holds for what everybody is sent, and for the private lines of each player.

## The page

- **7, 8, 9, 10**: done as asked, each with a mounted test. I took the cures out again one at a time, and the tests failed. For 8 the test counts every read of a height in a story, an offer and a deal: none for a message that changes nothing.
- **11**: a card that came by itself is a plain group, and the keys go on turning the board.
- **12**: one `Alike`, one `Answers`, and `AnswerButton` in place of `Choice`. A tax return is answered with the same buttons as any letter.
- **13**: the tools use `net/own.ts` itself. `tools/own.mjs` is gone.
- **14**: `whoseIs` goes by the id.
- **15**: `<bdi>` where a name stands by itself, and U+2068 and U+2069 in accessible names. Most names are inside sentences that are put together as text, the server's too. There a name with letters from the right is set apart as the state arrives (`net/apart.ts`), and every other table is left as it came.

## What H left

- **A press on a thing with something to settle deals its card.** Once that has been looked at, the next press in the same turn opens the page: somebody who is seeing somebody for twenty turns still has to reach their bank book.
- **Nothing is laid by the dice on a calm turn**, and there is no button to put it away. Both rules in `BeforeRoll.module.css` are gone.
- **Emblems** on the six cards. Five are J's, and VAT has a till of its own.
- **On a phone the welcome is the card of the move**, with *Carry on* solid. On a laptop it lies beside the dice as before.
- **Letters are on the envelope**, with the mark there, and on the settings button of a phone.
- `phoneGame` opens the flag to finish early, and `CallTime` has left `BeforeRoll`.

Mended on the way: the two answers to a late return were cut at the foot at 844x390, and the title beside a picture is smaller on a narrow phone, where a long word broke.

## Weight

| Gzipped | Before | Now | Limit, not moved |
|---|---|---|---|
| The table | 141.5 KB | 141.8 | 142.2 |
| The cards | 27.3 | 28.2 | 28.5 |
| The first page | 125.8 | 126.1 | 133.2 |

What lies on the cards of a case, a present, a hotel and a partner went from the table to the cards, or the table would be over. **0.4 KB is left in the one and 0.3 in the other.**

## Files of others that I touched

`types.go`, `protocol.ts`, `docs/RULES.md`, `PaperCard`, `giveWay.ts`, `Dealt`, `Laid.module.css`, `Hud.tsx`, `Layout`, `Corner`, `design/table/owners.mjs`, `RollMoment`, the lobby's names, and the tools `player`, `smoke`, `phoneGame`, `journeys`, `flight/table` and `table/keys`. **O** will meet `stages/cards.tsx` and `stages/dealt.tsx`, and `Decision`, which the film uses too. **P** will meet `Dealt.tsx`, where a card that lies by itself is a `div` now.

## Looked at

- **`npm run table -- --keys`**, all moments at all 13 sizes: 5,079 pictures, with 17 faults, all in the letter about VAT, whose answers ran out of the window. I mended that and drew the moments of H's cards and K's again, which are clean. Check drew all of them on the last commit.
- I looked at the welcome, the calm turn, the cards behind the slips and the letters at 1366x768, 390x664 and 844x390, and at some at 667x375, 360x740 and 320x640. The weakest: at 360x740 and 390x664 a case still shows only part of its evidence, and the answers to a late return on its side are tight.
- **Whole games with the real board** in Chromium, drawn in software: two people on a laptop (`smoke`), phones with each other (`smoke:phones`), and against a bot to the podium at 1366x768, 390x844 and 844x390.
- A name in Hebrew with a number in brackets, on a place card, a slip and a card at two sizes: it stays in one piece.

**Not looked at:** no real phone, no real screen reader, and no real graphics card. Firefox and WebKit only through Check.

## Left

- The sentences of the page still have names as plain text. Only letters from the right need more, and have it.
- The film (`RollStage`) still has `CallTime` in it, which goes with O.
