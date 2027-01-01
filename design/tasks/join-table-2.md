# Join the second wave of the table

**Branch:** `claude/table-2`, from `origin/claude/table`. Report: `design/reports/table-2.md`. Read `RULES.md`, `design/table/rules.md` and `design/table/plan.md` on `origin/life/tasks` first, then the report of each piece on its own branch, above all its section for whoever joins.

## What comes in, in this order
1. `claude/table-mend-1` fec851eb (shared parts)
2. `claude/table-m` a1560415 (others, time, trouble)
3. `claude/table-i` 56cd4056 (deals, shares, buyers)
4. `claude/table-l` (dream, stays, giving; take its newest commit)
5. `claude/table-n` 8707c381 (the board's side)
6. `claude/table-h`, `claude/table-j`, `claude/table-k`, as each is pushed with its report in `design/reports/`. They are still being built. Do all else first; then look for them every ten minutes or so with `git fetch`. If one is still missing after three hours, finish without it and say so plainly.

Merge each with git, one at a time, and run types and tests after each. Where two pieces made the same thing in two ways, keep one, and move the other over to it.

## What every report left for you
- **The weight.** The table may weigh 142.2 KB and that does not move. All forms of cards (deal, offer, letter, story, and what hangs from them: `FittedCard`, `PaperCard`, emblems) become a part of their own with `partOf`, fetched as soon as a game opens and while the opening is read, with **its own line in `tools/budget.mjs`** at what it weighs and no more than 10% above. Nothing may be fetched that no line counts: `closing/LastQuestion` goes into "The end of a game". A card that comes before its part has arrived shows its title and its picture's place, never nothing, and can be answered as soon as it is there. Somebody with a slow line, and one that fails: see that both work, in a browser.
- **The old cards go.** `CardStage`, `CardActions`, `DealFacts`, `StayFacts`, `useLeftOut`, `PAPERS`, `ReserveOffer`, `FromNowOn`, the watching half, `_closeUp`, `--lines`, `--town-bar`: whatever no game reaches any more goes, and tests that drew them ask the new forms the same questions. No test is dropped without saying which and why.
- **M's door** in `stages/card.tsx` (its section 3) once there is room. Whoever looks on sees `WatchCard`; where I and L made watchers' cards too (`WatchedCard`, `YesOrNo`), one way stays, with the strictest rule on what is private.
- **N's patch** for the two buttons on the strip (its section 3), with points 2 to 5 there; `BoardOutline` for a browser without 3D, and also when a graphics card gives up in the middle of a game (`settings/LostContext`), as rules.md asks.
- **`MoveCard`**: the fade lies over the answers; the line with the cash above a paper on a small phone on its side is too pale (3.9 to 1) for every form; `places.emblem` is reckoned for a deal, so an emblem beside a title never shows on an upright phone.
- **`ui/turn/TurnBar.tsx`**: its `go` must also call `lookRound(true)`, or the dice roll while the camera is away in the bay.
- **`Layout.tsx`**: `plainNews` and H's slip for cash count the same news twice. Count it once.
- **`tools/table/measure.mjs`** takes buttons of a question above a card for answers of the card: look only inside the card. `plainly.test` still asks for a solid *Buy it*: it goes, as the first rule of the table is that no answer looks better than another.
- Shared parts that nothing uses at the end (`Bars`, `Figures`, `Emblem`, others) go.

## What K must have cured: check it yourself, in the messages that the server sends
A security review of the first wave found these. Each needs a Go test that fails without its cure:
- Tax letters go only to the player they are for. Everybody else gets no more than that there was a letter.
- News, `cashMoves` and other private fields of a player are sent to others only from a list of what may be seen, so that a new field is private until somebody says otherwise.
- Letters of people who count on you stay public, as rules.md says.

## Proof
- `npm run table -- --keys` at all 13 sizes, with every moment of every piece. Look at the sheets yourself: is it one table, or nine people's work? Mend what does not belong together: sizes of titles, spacing, the order and looks of answers, wording.
- Whole games to the podium at 1366x768, 1920x1080, 390x844 and 844x390 with the real board, in Chromium; `smoke`, `smoke:phones`, `smoke:bots`; a game with a player that buys, haggles and borrows, as I did.
- All tests, types, build, budget, guards, Go tests (`TestEveryOtherRace` is known to be red at 80.4% and 81.1%; no other may be). Check on the last commit with its `headSha`, all else green.
- The report says what each piece lost or changed on the way in, the weights before and after, what was looked at and what was not, and what is left for O (the film), P (movement) and Q (clearing out).

**K is in** (`claude/table-k` 761f0579, green). Take it straight after `table-mend-1`, as it changes what the page is told of other players (`Seen`, `src/net/own.ts`, `putTogether` in `tools/own.mjs`) and every other piece has to read by that. It already has a part of its own for papers, with a line in the budget: make one part of that and the other forms, or two if that is fetched better, each with its line. An adviser's offer stays in the open, as the rules have it.

**J is in** (`claude/table-j` 2e3a3d37, green). Its emblems are fetched by themselves and no line of the budget counts them: give them one, or put them into the part of the card forms. `tools/smoke.mjs` must expect the question of what becomes of it all only when somebody still owns something, and print what each player owned when it fails.

**H is in** (`claude/table-h` a79653ee, green), so all pieces are. Do what its section for whoever joins asks, 1 to 8. Rather than living with the makeshifts: a press on a thing whose slip wants settling deals its card, *Carry on* is the solid button while the welcome is out, `phoneGame.mjs` opens the flag to finish early, and a card that opens by itself is marked up as the standard allows, with the tools and the board's keys taught to see it. On a phone the welcome to The Good Life is a great moment of the game: it may not stay behind a slip, so deal it as the card of that move, with the things under it in reach again once it is answered. Letters get room on the envelope.
