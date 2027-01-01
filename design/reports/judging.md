# judging: reading a deal must be worth it

Branch `claude/judging`, from `origin/claude/contracts` at `c5c2c6de`. **The aim is met in part.** Bad deals in The Grind now cost what they ought to, and the race of two is inside its target. But with the packs that a bot opens, reading well beats buying everything by a fifth only at some tables, and there are two findings that only the owner can settle (below).

## What was wrong

- **The game was too kind to bad deals.** A bad small property was no loss at all: whoever bought one came out £268 ahead on average, since buyers paid well over its mortgage.
- **Bots read the cards well, and use their money badly.** They turn down every bad deal. But they open the small pack until they have £11,000, and seldom borrow.
- **A wasted deposit hardly slows anybody.** Good deals come seldom and cash waits between them, so one bad deal cost 1 to 1.5 rounds in The Grind, and now costs 1.5 to 3. That limits what any change to the bad deals can do.

## What is changed

Each is for the owner to keep or not.

1. **Most bad deals in The Grind cost more each month, and similar ones sell for less.** 19 of the 22 have new figures. None is rarer or dearer, and no good deal is touched. For example, "House miles from campus" costs £1,000 a month and was £350, and similar ones sell for £150,000 and not £175,000. The timeshare, the concept cafe and the clifftop cottage are as they were.
2. **With two players, whoever has the last round alone gets an extra payday in cash as it begins.** If a payday would cost them money, they get nothing and pay nothing.

Ordinary bots are as they were. Teaching them to open bigger packs would have got them out of The Grind about six rounds sooner, which the task rules out.

`TestABadDealShowsOnItsCard` holds every bad deal to showing it: worth at least 30% less than its price, worth less than its mortgage, and costing no more than 7% of the deposit a month. `TestJudgingADealIsWorthIt` holds reading to at least 1.1 times buying everything, with four players. Both are new and run in Check.

## Is it worth reading?

One player in a way of their own among ordinary bots, 8,000 games each, on seeds used for nothing else. In shares of wins, where 1 is fair: give or take 0.02 with two players, 0.04 with four and 0.05 with six. Before → after:

| | Ordinary bot | Reads the card, borrows | Buys all, borrows | Buys all, cash only | Tosses a coin |
|---|---|---|---|---|---|
| Short, 2 | 1.01 → 1.01 | 1.03 → 1.03 | 0.92 → 0.91 | 0.84 → 0.84 | 0.69 → 0.67 |
| Short, 4 | 1.00 → 1.00 | 1.06 → 1.06 | 0.95 → 0.88 | 0.72 → 0.70 | 0.51 → 0.50 |
| Short, 6 | 1.06 → 1.04 | 1.12 → 1.11 | 0.92 → 0.88 | 0.69 → 0.66 | 0.44 → 0.43 |
| Normal, 2 | 1.01 → 0.99 | 1.03 → 1.02 | 0.95 → 0.92 | 0.86 → 0.84 | 0.71 → 0.68 |
| Normal, 4 | 0.99 → 0.97 | 1.06 → 1.04 | 0.93 → 0.86 | 0.76 → 0.71 | 0.52 → 0.50 |
| Normal, 6 | 0.94 → 0.93 | 1.01 → 1.01 | 0.88 → 0.86 | 0.68 → 0.67 | 0.46 → 0.45 |
| Long, 2 | 1.00 → 1.01 | 1.02 → 1.03 | 0.95 → 0.91 | 0.86 → 0.85 | 0.73 → 0.71 |
| Long, 4 | 0.97 → 0.95 | 1.01 → 1.01 | 0.89 → 0.85 | 0.74 → 0.72 | 0.54 → 0.53 |
| Long, 6 | 0.95 → 0.96 | 0.99 → 0.97 | 0.88 → 0.83 | 0.71 → 0.74 | 0.52 → 0.52 |

How many times as often the reader wins as somebody who buys everything **and is otherwise the same**, before → after:

| | Opens the packs a bot would | Always opens the big pack |
|---|---|---|
| Short, with 2, 4, 6 players | 1.12, 1.12, 1.21 → 1.12, 1.20, 1.27 | 1.27, 1.80, 1.93 → 1.32, 1.84, 1.98 |
| Normal | 1.08, 1.14, 1.15 → 1.11, 1.21, 1.18 | 1.25, 1.66, 1.74 → 1.29, 1.71, 1.72 |
| Long | 1.08, 1.13, 1.13 → 1.13, 1.18, 1.18 | 1.21, 1.54, 1.45 → 1.25, 1.59, 1.52 |

- **The aim of a fifth** is met everywhere by whoever always opens the big pack, and was before. With the packs a bot opens it is met at three tables of nine and nearly at three more (1.18). **With two players it is missed**, at 1.11 to 1.13.
- Single steps in these tables are often within luck. That buying everything became worse holds over the nine tables together.
- The column of cash only flatters reading, as whoever buys that way never borrows. Against a reader who pays only cash, the reader wins 1.06, 1.11 and 1.08 times as often in a normal game (1.03, 1.03 and 1.07 before).
- **Always buying is a little worse than an ordinary player.** The report of `contracts` measured somebody who buys all they have the cash for and is a bot otherwise. That wins 0.96, 0.91 and 0.88 in a normal game with 2, 4 and 6, against 0.99, 0.97 and 0.93 for a bot. It was 0.98, 0.94 and 0.88.
- **Never buying** stays the worst: 0.00 in a normal game of any size. Nobody is thrown out by one bad deal: 0.1 to 0.8% of those who bought one went broke at some time, against 0.0 to 0.2% who left it.

## What one deal comes to

Somebody with four players in a normal game who buys everything at the asking price, 8,000 games. In The Grind in pounds, and in The Good Life in best paydays:

| | Deposit | Left over in The Grind, after the deposit | In The Good Life, if they still have it |
|---|---|---|---|
| Bad, small property | 4,300 | +300 → -4,200 | 0.04 → 0.03 |
| Bad, small business | 4,000 | -3,100 → -4,400 | 0.01 → 0.00 |
| Bad, big property | 20,900 | -17,100 → -25,500 | 0.38 → 0.32 |
| Bad, big business | 21,700 | -17,500 → -22,000 | 0.28 → 0.10 |
| Good, small property | 3,100 | +13,800 | 1.0 |
| Good, small business | 2,600 | +2,700 | 1.3 |
| Good, big property | 18,600 | +7,900 | 4.3 |
| Good, big business | 18,800 | -3,400 | 5.7 |

- **When it shows**: a bad deal at the next payday. A good one pays a little each month, and nearly all it brings comes after The Grind, where a payday is worth a hundred.
- **What comes back when a bad one is sold**: small properties find a paying buyer 25% of the time and bring £4,100 (43% and £11,200 before). Big properties hardly ever do (14% and £31,300 before). Small businesses bring £2,900 and big ones £16,700, in 30 and 19% of cases.
- **In wins**: leaving the first bad deal that could be paid for, and not buying it, is worth 0.03 to 0.06 of a share with two players and 0.03 to 0.11 with four. Buying the first good big business and not leaving it is worth 0.2 and 0.4.

## Decisions for the owner

1. **Always opening the big pack beats everything else.** Somebody who reads, borrows and always opens it wins 1.2 to 1.3 times their share with two players, and 1.4 to 2.0 with four and six. They leave The Grind about six rounds before a bot. That was so before this task. Which pack to open is a bigger decision than which card to buy, and there is only one right answer. Putting it right means balancing The Grind again.
2. **In The Good Life, reading a big deal is not worth it.** Somebody who buys every one wins 1.15, 1.19 and 1.24 of their share (normal, 2, 4 and 6 players), and one who reads the words about 1.02 to 1.05. Even one who never misreads does no better than a bot. Cash counts for nothing at the end, so a thing with a snag is still worth having. I tried a snag that pays nothing, or loses money until it is mended, with mending at three and five times the cost. Buying everything still came out level or ahead, so that rule is **left as it was**.

## The race of two without the running start

The new figures did not move it. The extra payday did. Whoever reaches the flag wins, target 65 to 80%, 20,000 games each on the same fresh seeds:

| Two players | Short | Normal | Long |
|---|---|---|---|
| Without the running start | 79.5 → 77.6 | **80.9 → 79.3** | 78.2 → 76.7 |
| With it | 74.8 → 73.0 | 77.4 → 75.9 | 75.3 → 73.5 |

No limit is raised. The other races, 10,000 games each with the running start:

| | F8, whoever reaches the flag wins | F19, by job (under 1.6) |
|---|---|---|
| Short, 3, 4, 6 players | 76.7, 76.2, 77.1 → 77.0, 75.8, 77.4 | 1.25, 1.29, 1.40 → 1.26, 1.29, 1.40 |
| Normal | 73.9, 72.4, 72.3 → 73.9, 71.9, 73.2 | 1.41, 1.20, 1.45 → 1.41, 1.24, 1.42 |
| Long | 71.0, 72.6, 75.3 → 71.1, 72.9, 75.5 | 1.38, 1.30, 1.58 → 1.39, 1.26, 1.60 |

F19 in a long race with six players is now on its limit, give or take 0.16. F1 is the same to the round everywhere, and F2 to F21 miss nowhere that they did not miss before. Bots leave The Grind in the same round as before, give or take 0.1.

Check passes on the last commit with code, `36e27370` (run 53089119029).

## Do the rules and the help say the same?

Yes. `docs/RULES.md` has both changes, the help has the extra payday, and so does the log of the game. **The line on the board in the last lap still says only "with two turns"** (`frontend/src/ui/logic/closing.ts`). It is not wrong, but it is short of the payday. I left it, as others are rebuilding the interface.

## What was looked at

In Chromium drawn in software, with a throwaway copy of the server that deals chosen cards and a name of 24 letters, at 1366x768, 390x844 and 844x390, with reduced motion: a good business and property (Self-storage yard, Harbour cottage), middling ones (Cafe with a famous cake, Tired guest house, Flat with potential) and bad ones (Laundrette by the river, Flats with a cladding letter). What it costs each month, the full price and what similar ones sell for are all in view without scrolling, on all three. On the phones the mortgage fades out below them. Nothing scrolls sideways, and the console was empty. Nothing had to be mended, and no component was changed.

The reel is recorded again. Only the player's cash and last money in its final scene differ, and the winner is the same. Its tests pass, but it was not watched in a browser. Nor was the extra payday seen on a screen.

## What is left

- The two decisions, and the line in `closing.ts`.
- The picture of the concept cafe in the README is still true.
- Not measured: what judging is worth without the running start, and with three or five players. Three players or more without the running start were played only by Check.
- `go test -tags balance ./internal/game -run 'WhatJudgingIsWorth|WhatEachDealComesTo|WhatOneDealIsWorth' -v -timeout 90m` measures all of it again. `RACE_WAYS` picks some of the ways of playing.
