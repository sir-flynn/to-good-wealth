# game-mend: what was done

Branch `claude/game-mend`, from `origin/life/game`. All eleven points are done. None of them turned out to be wrong.

**One thing to decide first:** the judge now leaves more choices alone, so fewer people get a score. With four players it is about 43 in 100, where it was 71. Asking for eight choices in place of ten (`enoughChoices`) would bring it to about 70 again. See "Is it still fair?".

## The eleven points

1. **A deal and its loan.** What a loan costs each month, and any fee, comes off what the deal brought, for as long as the deal is held and the loan is owed. A loan that was paid back costs nothing more. A good deal that only its loan ruined now says "Good decision, but the loan cost more than it brought in", as that was no bad luck.
2. **VAT.** A business that would take its buyer past the line is not judged, nor is haggling over it. Where the card says what VAT takes, that comes off the income, and off how the deal turned out.
3. **The price of the deal that frees somebody** is not judged, whether they paid it or made an offer first.
4. **Turning something down** has words of its own, "On the whole, the card was in its favour". If it then went wrong, as a scam does, it is on no list. It still counts in the score, or luck would move it.
5. **The judge, once more**: below.
6. **Coming back by pressing "Roll the die"** no longer takes the news away. It goes with their next roll in a later turn.
7. **Tips** are neither shown nor counted while their reader is being played for, away, in bed or cut off. This is in one place, `ui/guide/Guide.tsx`, for all four tips.
8. **Deleted games** stay deleted: the tab remembers which report it kept, and the privacy page says so. If the browser refuses to delete, the page says that, and how to do it.
9. **A fault in the judge** stops only the judge. The game goes on, the players' log says once that nobody will be told, the server's log has the cause, and nobody gets a report. A rematch is judged again.
10. **`README.md`** names the speech as the exception.
11. **`more-stories.md`** no longer names the café. For `giving.md` I took the finished version from `claude/giving`.

Each of the first four, and 6 to 9, has a test that was seen to fail with its cure taken out. Of the kinds under 5 only the warning sign was tried that way, though each has a test.

## What else in the judge was unfair

I played 26 games with four kinds of bot, which gave 104 reports, and went through the choices marked poor or slip and samples of the good ones, each beside its card. I did not read every line of every report.

| What looked wrong | What was done |
|---|---|
| Paying the asking price was poor even where "the advert says no offers" | Not judged, unless the seller seems to be in a hurry. A good mark stays |
| "The sums were against it" about a seller's price, where the card has no such sum | "The clue was in the card" |
| Turning down a stranger with a warning sign was poor | Not judged, unless it is good |
| Saying yes to a stranger with one sign and the odds in its favour was poor | Not judged |
| A loan was taken to be kept for 6 to 24 months, though many could repay it in two | Both are worked out. If they disagree, it is too close to judge |
| Leaving a deal while owing a loan that costs more than the deal pays | Not judged |
| Leaving one with tax due, or without a month's costs to spare after that | Not judged |
| Leaving one whose words sound like a warning ("would like you to stop asking questions", "booked until October", "barely pays") | Not judged. Four deals are marked `worry` in `small_deals.json` |
| Leaving one after which more people would count on them, as the card says | Not judged from the second size on |
| A bad deal that gets its buyer out was "bad luck" when it fetched little | It has paid once they are out |
| Leaving that same deal was praised | Not judged |
| A bad deal was good for somebody who was free already | Judged by its sums |
| A low offer from somebody who could not pay the full price | Not judged |
| Haggling over a big deal whose words or survey say that something is wrong | Not judged |
| Haggling by somebody whom sellers trust, or whose dream helps, as nobody is told those odds | Not judged |
| Not mending something, or leaving a true letter, when paying would leave too little or put the dream out of reach that day | Not judged |

Looked at and left alone:
- "Start-ups sometimes close" is on the card, but by a rough sum a sound one is still well worth buying.
- "You got away with that one" for bad flats and garages is true: a buyer later paid up to twice their worth.
- What a partner hints at is on no card that is judged.

## Is it still fair?

Five kinds of bot, 2,400 games at each size of table, on the same seeds. Average scores, with the spread in brackets:

| | 2 players | 4 players | 6 players | 4 players before |
|---|---|---|---|---|
| Careful | 100 (0) | 100 (0) | 100 (0) | 100 (1) |
| Ordinary bot | 90 (9) | 91 (10) | 91 (11) | 91 (10) |
| Careless half the time | 87 (11) | 86 (11) | 86 (12) | 85 (12) |
| Careless | 71 (14) | 71 (15) | 71 (15) | 71 (14) |
| Says yes to everything | 47 (16) | 47 (17) | 49 (17) | 48 (16) |
| Correlation with luck | -0.05 to 0.05 | -0.10 to 0.01 | -0.07 to 0.03 | -0.07 to 0.05 |
| Seats with a score | 58% | 43% | 38% | 71% |

- They come apart as before, and luck does not move the score. The largest correlation, -0.10, is for those who say yes to everything at a table of four, and is within what the test allows.
- **Fewer scores** is the price. Before, it was 81%, 71% and 65%. With eight choices it would be about 79%, 70% and 65%. Those with 8 or 9 choices score within 5 points of the others on average, with a slightly bigger spread. I left ten, as it is a figure of the design.
- The careful bot reads cards in the same way as the judge, so its 100 says only that the judge agrees with itself. No person has been scored.

The judge still draws nothing from the dice and changes nothing: the test that compares them passes.

## What was looked at

In Chromium, drawn in software, at 1366x768, 390x844 and 844x390, with a name of 20 characters and reduced motion. The server was real, and the state was altered on its way to the page. No whole game was played by hand.

- **Past games**, with a browser that refuses to delete: the sentence fits, and with the keyboard the focus goes back to the button. After a real deletion and a reload at the end of a game, nothing came back.
- **A first deal** while played for: no tip, and none counted. Once back, both the tip and "While you were away" are there.
- **How well you chose**, with the new sentences, and the privacy page.

Nothing stuck out sideways and the console was clean. On an upright phone "Carry on living" at the end of a game takes three lines. That was so before, and I left it.

## Tests

`go vet ./...`, `go test ./...`, `npm run typecheck`, `npm test` (1,512 tests) and `npm run build` pass here.

Every job of Check passes on `98e925d`, the last commit with any code in it. The game in Chromium passed only at the second try. The first time, the lobby hung for a minute after a press on "Your dream", which is before anything of this task is on the page. Nothing was changed in between, and I did not look for the cause.

## What is left

- To decide between eight and ten choices.
- Another tab that has not kept the game, opened at its end after deleting, would still keep that game: only the tab that kept it remembers.
- Tips shown in the two turns before somebody is found to have gone quiet still count as seen.
