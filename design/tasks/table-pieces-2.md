# The table, wave 2: pieces H to N, what is dealt

The frame, the bank book, the passport, shares, people, beginnings and the end are on the table. You build **one** piece of what is dealt onto it; its letter is in your prompt. Seven people work at the same time without talking to each other.

**Base:** `origin/claude/table`. **Your branch:** `claude/table-<letter>`, in small letters.

## Read first, whole
- On `origin/claude/table`: `design/table/plan.md` (your piece in section 5, and sections 2, 3, 6 to 9 and 12), `design/table/rules.md`, and `design/reports/table-join-1.md`: at its end it lists your files, your door and what you must not touch. Where that list and the plan differ, the list is right.
- On `origin/life/tasks`: `design/table/drawings/B-*.dc.html`, by which your piece is measured. Open those of your piece in the browser at their own size and look often. **Never commit one**: the guard of the maps refuses them and looks at every commit, so a commit taken back does not help.
- The sheets of wave 1 in the running game. Yours is the same family: the same paper, type, spacing, covers and words for the same thing.

## What is different from the plan
- **No pull requests.** Push to your branch, run `node design/table/owners.mjs` for your letter yourself, and start Check with `gh workflow run check.yml --ref claude/table-<letter>`. Somebody else joins the pieces when all have reported.
- All the drawings count as what the owner wants, those at 390x664 too, so I and J may begin. Where a drawing and the rules of the game differ, the game is right. Say in your report where you met this.
- Decided: what cash the others have is only on the place card that is opened; of a letter the others see only that one came; in The Good Life businesses stand in the bank book.
- Whether a check was red before you is in the report of the join. Nothing else may be red, and no limit, rule or test is loosened.
- The server's rules do not change, but for K.

## K alone
Of a letter from the tax office the others may learn only that one came. Today the page hides the rest while the server sends it to everybody. Make the server send the sums, the kind and the words of such a letter to its own player only, and prove it with a test that reads what the other seats get. See that a game saved before this still opens, that whoever looks on and bots still work, and that what has to be public for a race (worth, if it is public today) stays as it is. Keep this in commits of its own.


### K: what the security review of wave 1 adds (checked in the code, all of it is yours)
The page does **not** hide these letters today, whatever the plan says, and the card is not the only way they travel. Close all of it:

1. **The page** (`LetterStage.tsx`, and `logic/announcement.ts`): with `watching` set it still draws the sheet, the aside, `ApproachFacts` and `MendingNote`, and the announcement says the letter's title. Whoever watches gets one neutral line, that a letter from the Ministry came for this player, whether it is a true one or a forged one, and the same line is what is announced. Do this even though the server will send less.
2. **The news on each player**: `News` in `Ministry`, `VAT` and `Taxes` (`backend/internal/game/types.go`, filled in `letterbox.go` and `vat.go`) holds whole letters and goes to every seat. It belongs in what only its own player gets (`Mine`).
3. **The cash history** (`cashMoves`, `advisers.go`: "Tax not declared", "Tax that went away") tells everybody, for eight moves, who hides tax and how much. Send `cashMoves` only to its own player.
4. **The rest**: let what others get of a player be built from a list of what is allowed, as `publicPlayer` does in the page, in place of a list of what is taken out, so that a new field stays at home by default. Out of the shared copy go at least `loans`, `ministry`, `taxes`, `vat` with `split` and `inTill`, `missed`, `cashMoves`, `dear`, `relying`, `next`, `hobbyNews` and the past of `fame`. Keep what a rule or a public picture needs (worth in a race, the countdown of fame, what an opened place card shows by `design/table/rules.md`), and bots and saved games. Where the page reads its own player out of the shared list, let it read from the private part.
5. **Letters from people who count on you** stay as they are: they lie on the plate and the table may hear them.
6. **Tests**: on the server, fill every private field with a marked word and look for it in what each other seat and a looker-on receives. In the page, `private.test.tsx` has to draw `LetterStage`, `CardStage`, `WatchStage` and `announcement()` for somebody else's turn with a marked letter.
7. `.github/workflows/check.yml`: on a push to any branch but `main`, `SINCE` is to be `origin/main`, and the commit before the push only on `main`: otherwise a map that one commit adds and the next takes away goes by unseen when a newer push cancels the older run.

## Done
As `RULES.md` and section 5 of the plan say, with `npm run table` and `npm run table -- --keys` clean for your moments. This is a piece of design and not only of code: set each screen beside its drawing, and mend what is less good: spacing, type, alignment and words as well as boxes. Then play a whole game with it and the real 3D board at 1366x768, 1920x1080, 390x844, 390x664 and 844x390. Be your own hardest critic before you report.

Weight: say what your piece adds and takes away. Take the old parts that only yours used out with it.

Report in `design/reports/table-<letter>.md`, pushed last: what is done, what differs from the drawings and why, what the one who joins must know, what it weighs, and what is left. Put the pictures of your four main sizes in Check's artifacts as the tool does, not in the repository.
