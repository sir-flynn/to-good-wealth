# contracts: work abroad that is worth a thought

Branch `claude/contracts`, from `origin/life/fairness` at `65791afd`. The contracts are done. **One job of Check is still red, and needs a decision** (below).

"Work abroad" is read as the contracts of "Other people's governments" (`rows.go`), since the figures in the task are theirs. Moving abroad (`abroad.go`) is not touched. "Each kind of job" is read as each profession.

## What had moved it

The contracts themselves had not changed. The game round them had. Measured at 15 commits from `1ffa9cba` (where the rules said +13 to +18%) to today, with two and four players, in normal and long games:

| | Paid | Cost | Ever tested by the papers |
|---|---|---|---|
| Before quarters and landmarks | 51 to 57% | 46 to 53% | 65 to 73% of contracts |
| Landmarks join the quarters (`24d01236`): points come faster, so a contract pays at fewer paydays | 40 to 44% | 47 to 50% | 65 to 70% |
| The flags go from 75 and 85 to 80 and 95 (`17591ad8`): the papers come before the last lap more often | 39 to 43% | 54 to 59% | 75 to 82% |

The average also hid two things. A contract that somebody else had held for three paydays was 20% worse than a fresh one, and no card said so. One signed within 15 points of the flag was money for nothing, as the papers never speak there.

## What is changed

- Each payday pays **13%** of a best payday, and was 7%. Signing pays 10% in every length. It was 35% in a short game, which is no longer needed.
- Nobody is asked while somebody is within 15 points of the flag.
- **The card says** for about how many paydays it will pay (5 for the first to sign, down to 2 for whoever follows late) and what the trouble costs most people. Both are worked out from the rules. "Your affairs allow it" therefore means: you are early enough for it to pay for its trouble.
- Bots go by those two figures, and take nine in ten of the contracts that pass.
- `TestAContractIsWorthAThought` is new and runs in Check. It fails if the contracts that the card speaks for leave 5 to 20%, or if the others stop costing something. That would have caught this drift.

## Figures

In percent of a best payday, by the same measure as before, on seeds that nobody had used (from 50,000,000), 1,200 games each:

| | 2 players | 3 | 4 | 6 |
|---|---|---|---|---|
| Short | +22 | +12 | +7 | +6 |
| Normal | +20 | +17 | +17 | +14 |
| Long | +12 | +9 | +12 | +15 |

Short with two players is a little over 20 on these seeds. On two others it came to +20 and +17, both before bots passed on one in ten.

Where all of four players sign everything, the contracts that the card speaks for bring in +12, +18 and +10% (short, normal, long). The others, about three in ten, cost 30, 24 and 26%. So always signing is worse than reading the card, and never signing gives up the gain.

By job, each contract counted alike, in a normal game (give or take 3 to 8): barista +3, florist +5, paramedic +7, postie +8, teacher +9, electrician +11, train driver +14, vet +15, software engineer +20, solicitor +21, pilot +21, GP +29. In a short game it runs from -3 (florist) to +33 (GP) and +44 (pilot), and in a long one from 0 (barista) to +17 (GP). **So some jobs are outside 5 to 20%.** The better paid leave The Grind later, when the last lap often comes before the papers. Not asking anybody from 20, 25 or 30 points before the flag hardly helped, and made contracts too rare with six players.

## The race

20,000 games each for normal games and for two players without the running start, 10,000 for the others, before and after on the same fresh seeds:

| | F8, whoever reaches the flag wins (65 to 80%) | F19, by job (under 1.6) |
|---|---|---|
| Normal, 2, 3, 4, 6 players | 77.1, 72.8, 72.5, 72.7 → 77.5, 73.0, 72.1, 73.3 | 1.50, 1.35, 1.29, 1.37 → 1.50, 1.36, 1.27, 1.29 |
| Short, 2, 4, 5, 6 | 75.5, 77.0, 77.7, 77.4 → 74.9, 77.1, 78.1, 76.7 | 1.40, 1.32, 1.18, 1.35 → 1.48, 1.35, 1.16, 1.34 |
| Long, 2, 4, 6 | 74.4, 71.0, 76.5 → 74.7, 71.7, 76.3 | 1.54, 1.34, 1.55 → 1.50, 1.37, 1.49 |
| Short, 2, without the running start | 80.3 → 79.9 | 1.33 → 1.35 |
| **Normal, 2, without the running start** | **81.0 → 80.9** | 1.46 → 1.44 |

Not measured on fresh seeds: three and five players in a long game, three in a short one, five in a normal one, and three or more without the running start. Check plays those.

No limit is raised. Three sets in `race_test.go` went red after the change though many more games showed no difference, so more games are played, as the note there asks: 7,200 for six players in a normal race (was 3,600), and 2,400 for each of the other races (was 1,200).

## What needs a decision

Check on the last commit with code (`c3e131a`, run 53062242852) is green but for one job, "simulations (every other race)". It fails on F8, whoever reaches the flag wins, for two players without the running start: **80.5% in a short race and 81.2% in a normal one, against a limit of 80%**.

Both races sit on that limit, and did before. Over 20,000 to 40,000 fresh games the short one comes to 79.9 and 80.3% before this change, and 79.9 and 79.9% after it. The normal one comes to 80.4 and 81.0% before, and 80.7 and 80.9% after. With no contracts in the game at all they come to 80.1 and 80.7%. `docs/RULES.md` already gives 80.6 for the normal one. Check was green on `life/fairness` because 1,200 games happened to fall on the right side, and any change that moves the dice draws again.

I could have tried small changes until the seeds came out green, and did not, because that would say nothing. Either these two get a limit of their own, as short races with three players or more and no running start have, or the last round gives the second player a little more.

## Other choices that are always yes or always no

One of four players answered one kind of card always the same way, over 4,000 normal games each. This is measured in **wins and points, and not in best paydays** as the contracts are. Give or take 0.05 of a share and 0.7 points. A bot that judges wins 0.97 of its share with 77.7 points.

| | Always no | Always yes, when it can be paid for |
|---|---|---|
| **Businesses** | 0.30, 56.6 | 1.07, 78.3 |
| **Properties** | 0.32, 51.7 | 1.05, 78.3 |
| Buying into something in The Good Life (`venture`) | 0.74, 74.1 | 0.97, 77.8 |
| Giving | 0.82, 75.2 | 1.02, 78.9 |
| Treats (`splurge`) | 0.85, 76.0 | 0.98, 77.6 |
| Places (`visit`) | 0.88, 76.0 | 1.02, 78.1 |
| Growing a business (`company`) | 0.90, 75.7 | 0.98, 77.9 |

- **In all seven, always yes does at least as well as judging.** Businesses and properties matter most: about a third of the deals are meant to be bad, yet whoever buys every one they can pay for does as well as whoever reads the card, or a little better. A person who reads better than a bot may still gain by it; that was not measured.
- Too close to call, so neither answer is plainly right: a buyer's approach, a hotel stay, meeting somebody, the car, a hobby, mending, ordinary tax planning, schemes and moving abroad.
- Not measured: shares, insurance, fixing a rate, pensions, court, haggling, problems and the press. Check's own tests of cover, credit, remortgages and pensions pass.

## What was looked at

In Chromium drawn in software, with a throwaway copy of the server that offers a contract at once and the longest name that fits, at 1366x768, 390x844 and 844x390: the contract card with all three stories and sums in millions, the card once signed, and the sheet about the contract on the first two. Signed with Tab and Enter on the laptop, by touch on the phones. Motion was reduced on two screens and not on the upright phone. Everything fits with nothing to scroll sideways, the focus is plain to see, and the console was empty. On its side the line that opens the sheet gives way to the long card, as the rules say, so the sheet was not seen there. Nothing had to be mended.

The reel is recorded again. The cash it is staged with went from 1,900,000 to 1,960,000 over the price, or the rival would have won. You now win by 114 points to 111. Its tests pass, but it was not watched in a browser.

## What is left

- The decision above.
- `TestWaysOfAnswering`, which is not in Check, asks that reading a notice well saves 12% of a best payday. It saves 11% with two players and 13% with four. Before the change it already missed with three players, at 9% over 600 games. Left as it is.
