# table-base: bring in the last release work, then the base of the new interface

The owner has chosen a new way to present the game, "Things on the table". Everything about it is on this branch (`life/tasks`) in `design/table/`: `rules.md` (every state, slip, card and word), `plan.md` (how it is built; the staff engineer has reviewed it), `places.mjs` (where everything stands at any size), `owners.mjs` (who changes which file) and `drawings/`. Read the rules and the plan whole before you begin. You do **wave 0** of the plan, and nothing of waves 1 to 3.

Base: `origin/claude/joined` at `79a81d67` or later.

## 1. Bring in the last release work
Merge `origin/life/finish` (11 commits: the release gate, servers listening on 127.0.0.1, podium buttons, the words for a resort's value). Keep both sides' intent, run everything, push, and push the same commit as `claude/joined-2` too, so that others can go on from it. If `claude/contracts` has reported by then (`design/reports/contracts.md` on it), merge that as well, its report first. If it reports later, leave it to the next person and say so.

One test is known to be red: `TestEveryOtherRace`, normal race of two without the running start, 80.6% where at most 80% is meant. Somebody else has it. Leave the rule, the limit and the test alone.

## 2. Wave 0 of the plan
As its section 4 says, with the ground rules of section 2 and what must hold in sections 6 to 8. Nothing that can be seen in the game may change: show it with pictures before and after at 1366x768, 390x844 and 844x390 in some ten moments, compared by a program. Weigh the joined commit first. The board was 408.4 KB of 461.7 in the last report, so the limit most likely need not move: say what the base adds.

The drawings of set 4 have been made, so nothing waits for them. Copy `design/table/` into your branch, as the plan asks. Where the code has changed since the plan was written (it was read against `life/whole` at `4838e218`), follow the code, mend the plan and the lists of owners, and say what you changed.

## 3. Hand over
When Check is green but for the one test above, push the commit as `claude/table` too. The next people, pieces A to G, start from it at the same time without talking to each other, so the doors between their files must be real: try this by making, in a throwaway commit, one small change in the files of each piece, and see that they merge in any order.

Write in the report for each piece A to G which files are its own, which door it goes through, and what it must not touch.
