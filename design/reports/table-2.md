# table-2: the second wave of the table, joined

Branch `claude/table-2`, from `claude/table`. All nine pieces are in: `table-mend-1`, K, M, I, L, N, J and H, each merged with git, with types and all tests after each. None is missing.

**Check on the last commit of code, `dad586827a988dc0db9ef30e389d5cd46541f2fd`: every job is green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`**, as known and with the same 80.4% and 81.1% ([run 53123722630](https://github.com/sir-flynn/to-good-wealth/actions/runs/53123722630)). This report is the only thing after that commit.

## For the owner to decide

1. **Whoever looks on reads less than before.** Somebody else's card says whose it is, its title, one figure and what came of it. The story, what could be answered, a stranger's clues, a hint about fame and what the seller said are no longer shown. That is the strictest of the three ways the pieces had, as the task asked. It is also less to follow while others play.
2. **The game as a whole weighs more**, though the table is under its limit. See *Weight*.

## 1. What was joined, and how

| | |
|---|---|
| **The cards are a part of their own** | `stages/cards.tsx` has every form, all news that is dealt and all emblems, K's papers and J's emblems with them. It is fetched as soon as a game opens, and when the introduction opens. `stages/dealt.tsx` says what is there before that: the title and the picture's place. Of somebody else's card it says only whose it is |
| **The old cards are gone** | `CardStage`, `CardActions`, `StayFacts`, `useLeftOut`, `PAPERS`, `ReserveOffer`, `FromNowOn`, `LastChoices`, `LetterStage`, `onPaper`, `usePapers`, `PriceLine`, `_closeUp`, `--lines`, `--town-bar`, and the half of every form that was for onlookers |
| **One way to look on** | M's `WatchCard`. I's `WatchedCard`, L's half of `YesOrNo` and J's of `Told` went |
| **One way to make room** | `PaperCard` does it (`table/giveWay.ts`). I had `FittedCard`, J `useBrief`, and each form its own rule for the emblem. So an emblem beside a title now shows on an upright phone |
| **One dress for answers** | `table/Alike` on cards with two or three, J's `Choices` for a story. The hard month and H's cards look the same now |
| **One way on** | "Carry on" everywhere, where some said "Continue", and one look for the single solid button |

**Also done, from the list of the task:** the two buttons of B-Bay on the strip; the board in lines when a graphics card gives up in mid-game; the strip at a phone's side counted among what is covered; the way back from the bay when a sheet says that it is your move; the fade and the pale line of cash in `MoveCard`; `measure.mjs` looks only inside the card; no solid *Buy it*. **News of cash is told once**: H's list leaves it to `plainNews`.

## 2. What each piece lost or changed on the way in

- **K:** the papers are no longer fetched 3 seconds into a game, but at once with the other cards. A bill says what insurance paid also when other cash has moved since; that line had been lost.
- **M:** the small card shows an adviser's offer by its title, and whether the answer was yes, as the rules have it. M had sealed it. VAT, and the man with a price for an honour, stay sealed, and a screen reader no longer hears their titles either.
- **I:** its own fading, fitting and card for onlookers.
- **L:** a stay named its price twice. It says it once.
- **J:** the emblems' own download, and the cards of others.
- **N:** nothing but the value that nobody read.
- **H:** the evidence of a case and the list of a last turn are on paper, no longer on dusk. *The Ministry has a question* has an outlined answer like the others. Its cards are named by their headings, which the shared mend asks for. `LastBuys` left the film, which never had a last turn.

### Tests that went or ask something else

- *Has a button for the story* (`story.test`): that button is gone. The test beside it now holds the story on a bill too.
- *Draws the card of before while the papers are on their way* (`papers.test`): in its place `dealt.test` holds what is shown before a card has come.
- *Gives everybody else the rule or the hint* and *shows everybody else the same card* (`craze.test`): others no longer see either. One test now holds that they do not.
- *Files every slip* and *counts the things that have news* (`slips.test`): nothing in the game used those two.
- About fifteen that wanted onlookers to read a story, a price or an answer now hold that they do **not**, and what they read instead.
- `plainly.test` asked for a solid *Buy it* after haggling, and now asks that there is none.

## 3. What the server sends

I took each cure out of a copy of the server and ran the tests. **Each time they failed:** the card of a letter with the seal, the log, what the board is told, and a private field (`cashMoves`) let into what others see. One test is new: letters from people who count on you, and an adviser's offer, stay in the open.

## 4. Weight

| Gzipped | Before (`table`) | All pieces as they came, without H | Now | Limit |
|---|---|---|---|---|
| The table | 137.9 KB | 159.6 | **141.4** | 142.2, not moved |
| The cards | in the table | part of it, and 5.4 of papers | **27.3** | 28.5, **new line** |
| The list of a last turn | in the table | in the table | **2.3** | 2.5, **new line** |
| The end of a game | 15.7 | 16.0 | 17.9, with the last question | 20, not moved |
| The first page | 124.2 | 125.3 | 125.6 | 133.2, not moved |
| The board | 408.4 | 408.9 | 409.0 | 461.7, not moved |

**Plainly:** table, cards, last turn and end come to 188.9 KB, where they were 153.6. So the second wave adds 35 KB, and only the splitting keeps the table under its limit, with 0.8 KB to spare. Every part that the table fetches has a line now. The plan's 122.2 is still 19 KB away.

## 5. Looked at

- **`npm run table -- --keys`**, all moments at all 13 sizes: 5,079 pictures. The last full run here had 201 faults, all one: H's cards were named in another way than the shared mend expects. After that was mended I drew H's and K's moments again, which were clean, and Check drew all of them on the last commit.
- I looked at the cards of every piece side by side at 1366x768, 390x844, 390x664 and 844x390, and at some at 667x375 and 960x560. **It is one table.** The weakest: a phone on its side, where a stay or a case is read in a narrow column with scrolling; the hard month at 667x375, with two lines of its story in view; and an evening out on a wide screen, which has much empty paper.
- **Whole games to the podium** with the real board in Chromium: against a bot at 1366x768, 1920x1080, 390x844 and 844x390, the game of two (`smoke`), and the one between phones. They were played on the commit before the last two small ones; Check played all three again on the last, in three browsers.
- **A player that buys, haggles and borrows**, four minutes in The Grind of an ordinary game at each of five sizes: 10 things bought, 11 offers made. At 844x390 the tool complains that the middle of the place cards' one button is empty board with three at the table, which I's report has too. I left it.
- **The cards on a bad line, in a browser:** held back for 17 seconds, the title stands there and the card can be answered as soon as it comes. Cut for a while, it is asked for again and comes by itself. Cut for good, it says so with *Reload*, and after that the same card is there.
- **A graphics card that gives up** in mid-game, at 1366x768 and 390x844: the board in lines after two seconds, the game goes on, and the picture returns with the card.

**Found in play and mended:** nothing fetched the cards before they were wanted, until a browser with a slow line showed it. In the introduction that made `smoke` miss a card.

**Not looked at:** no real phone, no real screen reader, no real graphics card. Firefox and WebKit only through Check. The hard month, a fresh start and the knighthood were seen in made-up moments alone. The browser here is older (159) than the one Playwright asks for.

## 6. Left

**O, the film:** `table/film.css`, the last rules of `Alike`, `DealCard` and `ChooseStage.module.css`; `RollStage`, `TurnNews`, `useTurnNews`, `EscapeNote`, `ActionPanel`, `RollButtons`, `MoneyButton`, `PassportButton` and `ui/layouts`, which only the film uses.

**P, movement:** nothing moves yet. The stamp, the key a buyer wants, a dream that is lifted, a card that turns or is dealt.

**Q, clearing out:**
- `covered` and `lines` in the store, `useCrowded`, `useLongRead`, and `atPost`, which only the tool reads.
- H's two rules in `BeforeRoll.module.css` that hide an empty card and its button. `Layout` should ask whether there is anything to lay.
- The visible half of `DreamReady`, whose words are on a slip.

**Not done from H's list:** a press on a thing with a mark still opens its page, and not the card that waits (the slip beside the dice does). H's cards for a present, hobby, partner, hotel, tax and VAT have no emblem. *Carry on* on H's own cards is outlined, as the dice are the solid button behind them.

**At 0.8 KB under the limit**, whoever adds to the table next has to take something out first.
