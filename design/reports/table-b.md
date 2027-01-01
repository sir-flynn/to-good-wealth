# table-b: the bank book

Branch `claude/table-b`, from `claude/table` at `9d88c6a0`. In wave 1 it is open in both frames: in the game as it is by the same buttons as before, and on the table by the book and the keys.

## Done

- **Two pages.** Left: cash with *Borrow*, net worth, and the month as two bars on one scale. Right: what you own, what you owe with *Repay*, and how far it is to leaving The Grind. In The Good Life: what is left each payday, what brings it, the way to the dream; and what you own, each with *Do it up or sell*.
- **The tabs** stand at the right, along the top under 1264 wide, along the top of an upright phone and at the left of one on its side. Pension, cover, borrowing, cash, looking back and whoever you are seeing have a page each. The stock market is the other thing to open from there, with the mark for a new report.
- **On a phone on the table** the tabs are *Each month*, *What you own* and *More*, as drawn.
- **One thing owned** is a card with a white roofline over the book.
- All that `MoneyPanel` alone had is on the first page: how long the cash lasts, the bill from abroad, tax set aside with its switch.
- When a button goes with what it did, such as a loan that is repaid, the keyboard is given the page and not nothing.

## Where it differs from the drawings, and why

- **"Living costs" and "Loan payments" are one line each.** The game does not have rent and the car apart, and each loan has its payment where it is owed.
- **"Passive income has to be more than your expenses"**, not "reach" them: with the same sum nobody leaves.
- **"Left each payday"**, where the drawing says "Stays with you". `plainly.test.tsx` holds today's words.
- **More tabs than three.** *Your money* leads back to the first pages. *Borrowing* and *Cash* have a tab because they are too much for the first pages.
- **Net worth, the total with cash, the question marks and the line of the dream** are not drawn. They were on the sheet and had to stay. Under the bar stands how much is still to go.
- *Repay* is not there while the loan cannot be repaid. The line says how much is short.
- At 1024 by 768 the last line about a loan that cannot be repaid is under the foot of the page and is scrolled to. At 390 by 664 so is the bar of The Grind, under its heading; at 390 by 844 it is in view, as drawn.

## For whoever joins the pieces

1. **Two smokes need one press more in the new frame, on phones.** What is owned and owed is behind a tab there. Press `NAMES.whatYouOwn` (new in `names.mjs`) before *What is You owe?* and *What is You own?* in `checkSheetEdges` of `smoke.mjs`, and before `growOrDoUp` in `grow` of `phoneGame.mjs`. So that those tools, which are A's, pass as they are, **the old frame has both pages under one another on a phone**. That goes by itself with the old frame: `split` in `Book.tsx`.
2. `Opened` has no tabs beside the sheet, so the book has a cover of its own, `money/Book.tsx`. C and D may have met the same. One of the covers could become the shared one.
3. *Your dream*, *Reputation*, *In court* and *Counting on you* lie in the book on dusk until C and E name them in `MOVED`. `Guest` in `Page.tsx` can go then. `homes.test.tsx` knows the book by "Your balance sheet", now the name that a screen reader has for its pages.
4. `LastBuys` (L) and `ArrivalSummary` (K) open `statement` to go to what you own. On a phone on the table they should open `owned`.
5. The help (F) and two hints in `logic` still say "Money and loans, then Pension and cover". Those are two tabs now.
6. News of the book is not listed at the top of its page yet. That is H's, with the slips.

## Tests

- `Statement.test.tsx`: three sentences were asked for in their new order or words: the first page, *Repay* without its saving, which is in the same line, and *Your money* for *Accounts*. Four tests are new, on tabs, phones, what is owned and a month that loses money. No other test was changed.
- 25 moments in `tools/table/moments/b.tsx`, at 13 sizes, among them ten things and seven loans, £123,456,789, nothing at all, another's turn, and a question while reading. `npm run table -- --keys` finds no fault in all 468 pictures. `B-Money` is held to 2px for where the sheet lies.
- Besides, every question mark was opened at five sizes, 286 in all, and its words were in full view.
- Looked at by eye beside the four drawings at their own sizes, and at 390x664, 667x375 and some others. In real games against bots and between two phones the book was looked at in the old frame only, as there is no new one yet.
- Here `npm run typecheck`, `npm test` (3,332 passed), the build, the budget, the owners, `smoke`, `smoke:bots` and `smoke:phones` in Chromium pass.
- **Check, at `c6ff896b`: every job passes but `TestEveryOtherRace`**, the one known to be red, for the same two races of two ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53074999199)). Only this report came after.
- **`smoke:phones` failed once in Chromium there and passed when it was started again**, with nothing changed. It was pressing *Buy 2* in the stock market while somebody else played, and that player's cash was £0 by then. It had passed here twice, and there in Firefox and WebKit. The sheet and the tool are not changed in this branch. I take it for a matter of time in the tool, whose cash goes between the look and the press, and have not proved it. A has the tool.

## Weight

The table went from 118.1 KB to 129.2 of 142.2. About 3 KB of that are `places.ts` and other shared parts that the game had not fetched before, and come once for everybody. About 8 are the book's. **That leaves 13 KB for the other pieces**, and the old frame still has most of its own. The first page and the board weigh the same.

## Left

- Nothing moves as it opens; that is P's.
- Not tried on a real phone or with a real screen reader.
