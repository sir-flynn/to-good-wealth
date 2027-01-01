# The table, wave 1: pieces A to G

The owner has chosen "Things on the table" as the new look of the game, and the base is in. You build **one** piece; its letter is in your prompt. Seven people work at the same time without talking to each other.

**Base:** `origin/claude/table`. **Your branch:** `claude/table-<letter>`, in small letters.

## Read first, whole
- On `origin/claude/table`: `design/table/plan.md` (your piece in section 5, and sections 2, 3, 6 to 9 and 12), `design/table/rules.md`, and section 3 of `design/reports/table-base.md`: your files, your door, and what you must not touch.
- On `origin/life/tasks`: `design/table/drawings/B-*.dc.html`. These are the drawings that your piece is measured by. Open those of your piece in the browser at their own size and look at them often. **Never commit one to your branch**: the guard of the maps refuses them, and it looks at every commit.

## What is different from the plan
- **No pull requests.** Push to your branch, run `node design/table/owners.mjs` for your letter yourself, and start Check with `gh workflow run check.yml --ref claude/table-<letter>`. Somebody else joins the pieces when all have reported.
- All the drawings count as what the owner wants. Where a drawing and the rules of the game differ, the game is right: after the Escape the points at the start are 20, not the 25 of `B-Turn`. Say in your report where you met this.
- Decided: what cash the others have is not on their seat, only on the place card that is opened; of a letter the others see only that one came; in The Good Life businesses stand in the bank book.
- One test is known to be red: `TestEveryOtherRace`, for races of two without the running start. Somebody else has it. Leave the rule, the limit and the test alone. Nothing else may be red.
- The server's rules do not change in this wave.

## A alone
Three parts, in this order, each pushed when it is green: laptop, upright, on its side. All behind `?frame=table`. **Do not turn it on for everybody and do not take the old frame away**: that comes when the pieces are joined. When the laptop's part is in, push that commit as `claude/table-a-laptop` too, so that it can be looked at early.

## B to G
Do not wait for A. Try your piece with `npm run table` and, in the game as it is, through the sheets' doors. It must read well in both frames until the old one goes.

## Done
As `RULES.md` and section 5 of the plan say, with `npm run table` and `npm run table -- --keys` clean for your moments. This is a piece of design and not only of code: set each screen beside its drawing and mend what is less good, the spacing, type, alignment and the words as well as the boxes. Be your own hardest critic before you report.

Report in `design/reports/table-<letter>.md`, pushed last: what is done, what differs from the drawings and why, what the one who joins must know, what the piece weighs, and what is left. Put the pictures of your four main sizes in Check's artifacts as the tool does, not in the repository.
