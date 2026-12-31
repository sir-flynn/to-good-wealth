# decision-score: how well somebody chose, apart from how lucky they were

Two branches at once, both from `origin/life/empire`:
- `claude/decision-judge`: the server. **First** settle and push the shape of what `Mine` will carry in `types.go` and `protocol.ts`, with a made-up example for the page's tests, so that the other can begin. Then the judge itself, in files of its own (`judge*.go`), for the first group below, its content, tests and measurements.
- `claude/decision-page`: the page. Fetch the shape from `origin/claude/decision-judge`; until it is there, write against the design below. The end page with the three best and three worst, the choice to show your own score to the table, the past games kept in the browser and shown on the welcome screen with a way to delete them, the help and the privacy page.

The score is not to change a single move, point or throw of the dice: every seeded test and simulation gives the same results as before. Measure it over many games between bots before trusting it: careful bots should score clearly better than careless ones, luck should not move the score, and the numbers marked * may be changed to make that so, with the figures in the report. If it cannot be made fair, say so plainly and leave it switched off.

The design:


It never touches the points, and only its owner sees it.

## Rules

1. **Only what you could have known:** shown odds, clues at their usual reliability, and what a card says. Never the dice.
2. **A mistake must be a mistake however you look at it.** Each choice is worked out at both ends of a range, and the kinder answer is used. The Grind: 6 to 24 months*. The Good Life: 3 to 10 paydays*. A point of name: 20% to 60% of a payday.
3. **Nobody is marked on love, kindness, dreams or friends.**
4. **Judging stops when the last lap is called.** From then on, points matter and money does not.
5. **Only your own moves count.** Anything the game does for somebody away, asleep or out of time is left out.

## The one sum, for every deal

> what it brings in over the time
> − what the borrowing costs over that time
> − what mending it costs
> + what it would sell for at the end, less what is still owed on it
> − the cash you put in

- **A deal that has you out of The Grind on your next turn is never poor,** however dear the loan.
- **Leaving a big deal is never marked down,** and nor is leaving any deal with a snag. Leaving a sound small deal counts only if you could have paid the deposit and kept a month's costs in hand.

## Scale

- **Stake:** the best choice less the worst. If that is under 5%* of a payday, the choice is too close to judge.
- **Share lost:** how much of the stake your choice gave up. Up to 10%* is *good*, up to half* is a *small slip*, and more is *poor*.
- **Weight:** the stake, counted as one payday at most, and **as a third of a payday* at most for haggling**.
- **Score** = 100 × (1 − the weighted average of the shares lost). Under ten* judged choices, it says "Too few to score".

Because each card is measured by its own stake, a scam counts as a real mistake even though it is small beside a salary, and house prices no longer drown everything.

| Worked again | Result |
|---|---|
| Biscuit Coin, £850, two warning signs, says yes. Loses about £270 on average, where a check gains £40 | Gives up the whole £310: **poor** |
| Flat at £78,000, eager seller. 10% under is best, saving £6,240 on average | 10% under **good**. 15% under gives up 15% of the stake, a **slip**. 5% under gives up 45%, a **slip**. Full price **poor**, but at the smaller weight |
| Laundrette, all £12,000 borrowed, £150 a month worse off | **Poor**, unless it has you out next turn |
| *The Full House* cover on a £3,050 salary | At £20 a month, **too close to judge**. At £55, leaving it is **good** |
| Paint over a leak that grows, at flats paying £58,000 | **Poor** at 3 paydays and at 10. Leaving it is **close**. Mending it is **good** |
| Flats with a snag costing £122,000, paying £58,000 | £52,000 up after three paydays: **not a money mistake**. The missed clue goes under "Reading the clues" |

## Reading the clues

This has its own line and stays out of the money score, because it partly tests how well somebody reads. It counts hotels, letters, snags, repairs whose words give them away, and false Ministry letters: "You spotted 7 of 9."

- **After a clean survey, buying is never held against you.** Surveys are wrong 12% of the time.
- A false Ministry letter is never judged by the stranger sum. It is always a scam, so using that sum would be wrong, and using the truth would be unfair.

## What is judged, and when it is added

- **First:** small deals and their loans, haggling, strangers, repairs, letters, tax returns.
- **Later:** insurance, court, press, problems, tax advice, VAT. Then shares (one choice for each company report), fixed rates, big deals.
- **Never:** profession, dream, outings, giving, gifts, love, living abroad, votes, the casino, growing, doing up, floating, quick sales, repaying, remortgaging, cheap work, hiring rivals' people, the pension, the car.

## Words

| | Went well | Went badly |
|---|---|---|
| **Good** | "Good decision, and it paid." | "Good decision, bad luck." |
| **Poor** | "You got away with that one." | "The clue was in the card," or "The sums were against it." |

- Three best and three worst, one of each kind in each list, never padded. A good decision with bad luck always gets a place among the best.
- **Luck** says "**On these choices,** luck was against you by about two paydays", because it leaves out dice, babies and redundancy.
- No "should have", no advice, no red, and never a card's right answer.
- Each person may show their own score to the table, or not. Nobody is told who did not. Lists are never shown to others.

## Secrets

- Nothing shows during play: no count, sound or pause.
- The report goes only to its owner, through `Mine`, once the result is fixed.
- A settled court case never revealed the other side's paper, so the report may not mention it.
- **Test:** change every hidden fact, including the count of warning signs that nobody has been shown, and choose again. Every money verdict must be the same.

## History, on the player's own device

- One entry a game: date, length, place, score, number judged, and stake and loss for each kind. No names. The last 50*. Each game has a random id, so refreshing the end page never saves it twice.
- It compares the last **ten** games with the ten before, and speaks only if the change is 10 points* or more: "You are choosing better." It never says "worse". With five games against five, the critics' estimate is that chance alone would show a change more than four times in ten.


