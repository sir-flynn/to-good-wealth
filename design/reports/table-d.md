# table-d: shares

Branch `claude/table-d`, from `claude/table` at `9d88c6a0`. Page only.

## Done

The stock market is a folder of paper, in both frames: `npm run table`, and *Shares* in the game as it is.

- **Laptop:** two pages. At the left the three companies, the shares from cards and how others turned out, each a row. At the right the one that was chosen. *Bank book* stands beside it.
- **Upright and on its side:** one page, with the companies and *From cards* as tabs. How others turned out stands at the end of each company's page, and opens as a page.
- **A company's page:** a bar for each report with what you paid as a line, the latest report, its three figures, what you hold, what it makes, and the earlier reports. Cash, selling and buying stay in view below, or beside it on a phone on its side.
- **Shares from cards** can be sold in the folder in The Good Life, at the start of your own turn: the move that the bank book makes, by the same rules. In The Grind the page says when they sell.
- Buying and selling work on others' turns with live prices. When the market is shut one line says why, and the prices stay.
- A company that ends while it is being read gives its page to how it ended. Nobody finds the next company's buttons under their hand.
- When a trade is refused the folder says so. It was said only on the board, behind the sheet.
- The folder opens at news of a company you hold, then at any news, then at what you hold.
- The arrow keys go through the rows and tabs.
- Both sentences of `plainly.test.tsx` are there, word for word.

## What differs from the drawings, and why

- **"No report yet" cannot happen:** the game gives every company one report as it opens. It says *One report so far*, with one bar.
- **The tax is a line under the sale**, not small words on the button. It has more to say (abroad, a loss, what is free) and its question mark. `goodLifeTax.test.tsx` looks for that sentence too.
- ***Max* stays**, and the number can still be typed, on a line of its own. So on phones the words of a button take two lines.
- **B-SharesCards has the words of the latest card, and the range a price usually has.** The page is sent neither once the card has gone. Both are left out, as the server does not change in this wave.
- The question marks beside the figures, *Earlier reports*, what the company makes and the lesson about low prices are not drawn. They were there before, and have stayed.
- With two or more shares from cards, the lesson has to be scrolled to on a laptop.
- B-ReportCardsPhone says once that neither has gained. Here each says it for itself.

Nothing was drawn for 960 to 1279 wide or for a phone on its side. Those follow B-MoneyNarrow and B-BookSide.

## For whoever joins this

- **`Opened` has two faults**, which I mended only for the folder, in `Folder.module.css`, as it is not mine:
  - On a laptop the sheet is 38px shorter than its place, as the browser's own `max-height` for a dialog is inherited.
  - On a phone it hangs from the top of the window, over the crew row, as the browser's own `top: 0` counts for more than `bottom`. It needs `top: auto`, and `max-height: none` on the sheet.
- **`Opened` cannot be dressed.** The folder's cover, tab and *Close* are styled from inside with `:has()`. If B and C needed the same, a `look` on `Opened` would be better than three of these.
- **`Explain` keeps Escape to itself when it is open only because the mouse lay there.** `smoke:bots` found it. The folder works round it in `useEscape`; the cure belongs in `Explain`.
- **On phones under 375 wide the bar that says you are needed** stands at the foot of the folder. A long name takes three lines there, which do not fit above the sheet.
- **`OldFrame`** tells a folder in the old frame how large the window is. It goes with the old frame.
- **`QuantityStepper`** looks a little different wherever it is used: a line under the number in place of a box, and its height can be set with `--step-high`. Its props are the same.
- `CompanyReport` takes what it took, as the tests of I and K draw it. `OtherShares` has gone.
- "You sold 200000 shares early" has no comma: that is `plural` in `ui/logic`, as before.

## Looked at

13 moments at 13 sizes, 169 pictures, with the keyboard gone through, no fault: the drawing's state, the longest names with seven reports, a million shares and £123,456,789, nothing at all, out of reach, after a roll, another's turn with a question coming in, a company that has gone, both rings, and the old frame. I looked myself at the first four sizes for the main moments and at 1024x768, 960x560, 844x390, 768x1024 and 320x640, beside the drawings. The sheet stands within 2px of where it is drawn at 1366x768.

- At 390x664 the three figures show with both answers, without a scroll. At 320x640 they are scrolled to.
- At 960x560 the whole page at the right scrolls, and the answers are below the fold.
- At 667x375 two of the three figures show; the third is scrolled to.

The folder has no movement of its own, so there is nothing for *Reduce motion* to stop. P has the opening of things.

## Weight

All that is drawn over the board is 127.7 KB gzipped, of 142.2. It was 118.1 before, so this piece is 9.6 KB, with the parts of `ui/table` that it is the first to bring into the game.

## Checks

- **Check at `93362787`: every job passes but `TestEveryOtherRace`** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53074041042)), red for the two races of two without the running start, as in the report on the base. The games pass in Chromium, Firefox and WebKit. Only this report came after.
- An earlier run failed in Firefox, upright, for the Escape described above. It is mended, and the same game passes.
- Here the types, all the tests (3,334 passed), the build, the budget, the owners for D, `npm run table -- --keys` and the three games in Chromium pass. Go was not run here, as nothing of the server has changed; Check ran it.
- The pictures of all sizes are in Check's `pictures-chromium`, for three days.

## Left

- The words of the latest card and the usual range, if the server is ever to send them.
- Seen only in browsers on a computer: no real phone and no screen reader.
