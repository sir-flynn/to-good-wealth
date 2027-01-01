# next-sums: a deal does not do its own sums

Branch `claude/next-sums`, from `life/next`. All five points are done. No rule, amount or bot has changed.

**Cause.** The server sent one figure for a deal, `cashflow`, and the page printed it beside the price with its sign. Other places said the same again: "More about it", the way out of The Grind, the note on what is left, the loan, the stake in a hotel, a company's shares, the quarters, a few stories and the film.

## What it is now

![A bad deal and a good one](next-sums/bad-and-good.jpg)

Where the answer stood there are two sides of an account book: **In each month** and **Out each month**. Every deal has them, good or bad, in the same place, colours and order. Nothing adds them up. Once it is bought the card says it plainly, beside the same parts.

| Before and after | |
| --- | --- |
| Laptop, 1366x768 | ![](next-sums/laptop.jpg) |
| The same, bought | ![](next-sums/laptop-bought.jpg) |
| Phone | ![](next-sums/phone.jpg) |
| Phone, with a loan that ends badly | ![](next-sums/phone-loan.jpg) |
| Phone on its side | ![](next-sums/phone-side.jpg) |
| A big deal in The Good Life | ![](next-sums/big-deal.jpg) |
| In a real game, 1368x912 | ![](next-sums/real-game.jpg) |

## The parts

The server did not have them, so `months.go` works them out from what it did have and sends them as `month` on the card.

- **Mortgage:** 6% a year of what is owed. It is fixed when the deal comes up, so neither the interest rate nor a discount moves it. That was already the rule.
- **Takings** of a business are its turnover, the same that VAT goes by. **Rent** covers the mortgage, the usual costs and what is left, or 12% of its worth a year if that is more.
- **The rest** is what it costs to run, in one or two lines by the class: service charge, upkeep, cleaning, staff, stock, and so on. A class always has the same lines, or their names would tell.
- Figures are rounded so that the sum can be done in the head.
- Only its own player is sent the parts. On a big deal they come from the seller's word, so they say nothing of a snag.

These figures are new to the game and made up by me from the old ones. They are worth a read: `go test -run WhatADeal ./internal/game` holds them, and the table is at the top of `months.go`.

## What else I decided

- **Tax** is on every deal in The Grind as "These figures are before tax", with why behind the question mark. **VAT** stands among what goes out for whoever is registered, also at £0, since a missing line would mean a loser. **A loan** says what it adds to what goes out. **An empty month** is not in the rules, so no card speaks of one.
- **The warning** comes where the next payday could not be paid, and also where it could but would bring a fresh start. It names no sum for the deal. Before, a slower slide (up to 12 paydays) was told too. That gave the answer away, so **it is gone from the card**. It is still in the bank book as soon as it is true.
- **Somebody who loses money already** is told so beside a price, in the same words for every deal.
- **The coloured bars are gone** from deals. They compared the price with the worth for the player, and their room was needed. The figures are all there. On low windows with many buttons the price and the worth stand with the words, which may have to be scrolled. The parts never do.
- **Stakes in hotels** have parts as well. **Shares** always show their dividend, without a plus and also at £0.
- **Quarters** no longer say by how much somebody else would still run one, as the sum could be read from it.
- **Ten stories** were reworded: those that said "It barely pays" or that the rent did not cover the repairs, three garages without a tenant that now had a rent, and the hotel that made every payday "a little better". Each keeps its warning sign.
- **For a beginner** the tip on the first deal opens with "Take what goes out from what comes in." The help has a new subject, "Do the sum on a deal".
- **The film** says that too, in place of "This one pays you every month", and no longer calls the timeshare a bad deal before it is left.
- Growing a business of your own, cars, treats, hotels to live in, cover and babies say what they cost, as before.

## Checked

- New tests: the parts come to `cashflow` for every deal in every wording, every big deal and every hotel; classes do not differ in their lines; no story says the sum; the page of a good deal and of a bad one is the same but for the figures, for somebody rich, nearly out of money, short, and with each kind of VAT; the sum is nowhere before it is bought.
- Deals, shares and buyers were drawn at 1368x912 too: nothing wrong. At 320x568, which that tool does not usually draw, four longest big deals are tight, with 11 faults where there were 11 before.
- A real game against a bot on a laptop and a phone: the six cards looked at added up to what they paid, with nothing in the console. That was before the faults from the reviews were mended.
- All frontend tests (5,009), types, `npm run budget`, `go vet`, and the whole of `npm run table -- --keys` (5,469 pictures). [The Check is green](https://github.com/sir-flynn/to-good-wealth/actions/runs/53195657406) on 95f769c8, the last commit with any code. The one before it found "More about it" cut by 3px on two cards of the film on a tablet, so the film now lets a card be 470px high, not 430.
- Two reviews by agents. The one for leaks found none. The engineer found five faults, all mended: no warning of a fresh start at the next payday, the missing VAT line, a bought business that left VAT out of its total, the quarters, and the garages.

## Left

- The code of the cards is at its limit in `npm run budget` (28.5 KB of 28.5). `life/next` has moved on since this began. The two merge without a conflict, but I have not built or measured them together. The next job that adds to a card has to take something out.
- `Bars` is used by no card any more, only by the drawing tool. I left it, as it is not mine.
- "It would be yours", on a quarter, still depends on what a deal pays, though it gives no figure.
- I have not measured whether people now buy more bad deals. Bots read the figures as before.
