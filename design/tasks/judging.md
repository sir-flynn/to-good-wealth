# judging: reading a deal must be worth it

The game teaches people to judge a deal: what it costs, what it brings in, what similar ones sell for. About a third of the deals are meant to be bad. Yet the report of `contracts` (on `claude/contracts`, `design/reports/contracts.md`) found that a player who buys every business and property they can pay for does as well as a bot that judges, or a little better (1.07 and 1.05 of a fair share of wins, against 0.97). If that is so for a person who reads well, the card in the middle of the game is no decision at all.

Base: `origin/claude/contracts`.

## 1. Find out first
- Is the game too kind to bad deals, or is the bot a poor judge? Write, for the tests only, a reader who uses nothing but what stands on the card and in the player's own bank book, and uses it well. Measure it beside the bot that judges, one who always buys, and one who buys by the toss of a coin at the same rate, in normal games with 2, 4 and 6 players and in short and long ones, one such player among ordinary bots. Use fresh seeds and enough games for a difference of 0.05 of a share to be real.
- What does one bad deal cost whoever buys it, and what does one good deal bring, by kind and size, in best paydays? When does each show? How much of a bad deal comes back when it is sold?
- Does it differ in The Grind, where there is little cash, and in The Good Life?

## 2. Then mend it, if it is the game
Aim: in every length, whoever reads well wins at least a fifth more than whoever always buys, and always buying is a little worse than an ordinary player. Nobody is thrown out of the game by one bad deal, and never buying stays the worst of all.
- Prefer that bad deals cost what they ought to (upkeep, empty months, what similar ones sell for, being hard to sell) to fewer or dearer good ones: the owner already wonders whether opportunities come too rarely in The Grind, so they must come no more rarely than now.
- **A bad deal must show on its card** to somebody who reads and reckons. No hidden trap, no verdict in words. The figures shown stay true.
- Teach the ordinary bots to read as well as is fair for their kind, if they are poor at it.
- Escape from The Grind must take about as many turns as now, and F1 to F21 in `docs/RULES.md` must hold as now.

## 3. The race of two without the running start
Whoever reaches the flag wins 80.7 to 80.9% of them, where at most 80% is meant, and the test is red for that. See whether what you do in part 2 moves it. If it does not, try one small and plain change in the last round for a table of two (the report of `contracts` names one), and keep it only if every other race stays inside its targets. If nothing plain helps, leave it and say so. Raise no limit.

## 4. Report
Tables before and after, each rule that changed in one plain sentence for the owner, who decides whether it is kept, and whether `docs/RULES.md` and the help say the same as the code. Look at a good, a middling and a bad card for a business and a property at 1366x768 and 390x844.

Leave the interface's files alone apart from the words and figures on these cards: others are rebuilding it at the same time.
