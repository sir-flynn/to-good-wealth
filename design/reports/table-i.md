# table-i: deals, shares and buyers on paper

Branch `claude/table-i`, from `claude/table`. Deals, big deals, stakes, a business that could grow or float, shares from a card, buyers, the offers, and the choice of a small or a big deal lie on the table as paper, on every size.

**One thing is red because of this piece: the table weighs 147.6 KB of 142.2, 5.4 too much** (see "Weight"). It needs a decision from whoever holds the budget, or from the owner.

## Done

- **Deal** (`card/DealCard`): emblem, the seller's words and the story in one breath, what it takes now and brings each month, full price beside what similar ones sell for, then the answers. *More about it* opens every figure in words, turnover and customers, who would count on you, and how much of the way out it covers.
- **The offers** (`haggling/Offers`) are the same card turned over: the full price and each offer with what it takes now, its mortgage, what is short and the loan for that. Then *Back*, and *Borrow*.
- **Big deals**: *Buy it* turns to the two quarters. A survey stands among the answers.
- **Shares** (`card/SharesCard`) and **buyers** (`card/SaleCard`): what arrives in cash, and how it is reckoned. The bank's offer opens in the same card.
- **Somebody else's** (`card/WatchedCard`): their name, the title, one figure and what came of it. Nothing private.
- **Small or big** (`turn/ChooseStage`): two cards face down.
- **Emblems**: 14 new ones, for every class of company and home that the server deals, and the certificate.
- Gone: `DealFacts`, `AssetSale`, `ShareTrade`, `ShareFacts`, `SellerNote` as it was, and their parts of `CardStage` and `CardActions`.

## Where it differs from the drawings, and why

1. **Buy it.** B-Deal has two answers, for somebody who is short. Whoever has the money gets *Buy it* first as well, as `render.test` asks that the asking price stays one press away.
2. **Borrowing is a press of its own**, as it is a move of its own on the server. So "Pay the full" is out of reach, with a dashed edge, until the loan is there; B-OfferPhone draws all three alike. The set's own words ask for the button, and it stands beside *Back*.
3. **The emblem is a little lower** than drawn, since *More about it* takes a line. With the longest words it goes, as the rules say.
4. **B-OfferPhone at 390x844** has the things in one line: the game's words about the offer, and what the loan would do, are longer than those drawn.
5. Bars give way to their sums where height is short and the answers need two lines.
6. The last button still says *Continue* and not *Carry on*: the word is in `logic/cardMoves`, which is not mine.

## Looked at and measured

- `npm run table -- --keys`: all 2,569 pictures of the whole table at 13 sizes, with the keyboard, without a fault. Mine are in `moments/i.tsx`.
- **Played on the real board by a player that buys, haggles and borrows**, which the tools' own never does, at the five sizes. This is where I found the one bad fault: "You would lose £788 a month" was plaster on paper and could not be read. Mended, with a moment that holds it. In the same games the tool complained of two things that are not mine: with three at the table on its side, the middle of the place cards' one button is empty board; and a label on the board is 12.5px.
- `smoke`, `smoke:phones`, `smoke:bots` on the laptop, and a whole bot game of 42 rounds at 390x844 passed here, the first and the last two before the final small mends to the cards.
- The film was looked at card by card at 1366x768 and 390x844. The new cards were cut off in its old frame, so they have a small form there, in the last rules of `FittedCard`, `DealCard` and `ChooseStage.module.css`. **O takes those away.**
- No real phone and no real screen reader.

## Check

[Run 53109055201](https://github.com/sir-flynn/to-good-wealth/actions/runs/53109055201), on the last commit of code. Chromium, Firefox and WebKit are green with all three games in them. Red, now or in the first attempt:

- **The budget**, because of this piece.
- **`TestEveryOtherRace`**, as known before: 81.1% and 80.4%, the same figures as in the join. Nothing of the server is changed here.
- **`smoke:bots` on a phone, in Chromium upright and in WebKit on its side: an older fault of the tool.** When the bot wins its dream while the tool is still opening one sheet after another, that news is dealt as a card, and on a phone the passport and the picture leave the table. The tool then waits a minute for a button that has gone. `claude/table` without this piece does the same, 2 times in 28 here. I left it, as `botGame.mjs` is A's. It was red in the first attempt only. I ran the failed jobs once more after finding the cause, and **all three browsers are green in the second**, `smoke:phones` included.

## Weight

| The table, gzipped | |
|---|---|
| Before | 137.9 KB |
| With this piece | 147.6 |
| Limit, not moved | 142.2 |

Of the 9.7 KB, 2.9 are emblems. Some of the rest is `PaperCard`, `Figures`, `Bars` and `Rows`, which were in no game until now and which J, K and L will use too. I tried writing the emblems more tightly: 0.1 KB, so I left them plain. I could have fetched the emblems as a part of their own, which the budget would not have seen without a new line. I did not, as that only hides the weight.

**To decide:** the other pieces of this wave will go over as well. I would make the forms of cards a part of their own with `partOf`, fetched while the opening is read, with its own line in `budget.mjs`, as was done for the end of a game.

## For the one who joins

- **`CardStage` hands these three forms to their papers itself** (`PAPERS`), so that tests of others which draw `CardStage` draw the real thing. Whoever is last takes it away.
- **`FittedCard` is for J, K and L too**: a `PaperCard` whose emblem takes what its words leave, whose words fade where there are more, and whose answers all look alike. `Offer`, `PriceLine` and `afford/*` keep their props.
- **Three things in the frame that every paper will meet**, which I got round in `FittedCard.module.css` and which belong in `MoveCard`: the dusk fade lies over the answers, and keeps itself there because it is 2px higher than it takes away; the line with the cash at 667x375 is too pale without its card (3.9 to 1); and `places.emblem` is reckoned for a deal, so that on an upright phone an emblem beside a title never shows.
- **`measure.mjs` takes the buttons of a pause question for answers of the card** when somebody else's card is an `article`. Mine is a group, and so not taken for one.
- **`plainly.test` still wants a solid *Buy it*** once somebody has haggled, against the first rule of the table. The class is there, and on paper it looks like the other answers. The test can go.
- The tip on a first deal says “Buy it” also where that answer only comes with the money. It is H's.
- A stake in a hotel shows the plain sign until L draws the bell.

## Left

- The weight, above.
- The key that a buyer wants does not lift, and nothing turns or slides yet: that is P's.
- Shares cannot be sold for a deal, as the join says. Nothing changed there.
