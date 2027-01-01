# The table, wave 3: mend, film, movement

Three people work at the same time, each on one part, from `origin/claude/table-2` (68ae3dd6): **M** on `claude/table-mend-2`, **O** on `claude/table-film`, **P** on `claude/table-motion`. Reports: `design/reports/table-mend-2.md`, `table-film.md`, `table-motion.md`. After that somebody joins the three and does Q, clearing out. Read `RULES.md`, then on the base `design/table/plan.md` (sections 2, 3, 5 to 9, 13), `design/table/rules.md` and `design/reports/table-2.md`. Look at the drawings `design/table/drawings/B-*.dc.html` on `origin/life/tasks`, and never commit one.

Keep to your own files where you can, and say in your report which others you touched and why. No limit, rule or test is loosened. The table is 0.8 KB under its limit: whoever adds takes something out. Check by hand with `gh workflow run check.yml --ref <branch>`; all green on your last commit but `TestEveryOtherRace` (80.4% and 81.1%).

## M. Mend after two reviews
**What others are sent** (each with a Go test that fails without its cure, also over the log and for the answer, not only for the arrival):
1. `Public` in `public.go` embeds `*State`, so whatever is new on `State`, `Card`, `Roll` or `Happening` goes to everybody. List the fields of `Public` and of a card as others get it, as `Seen` does for a player, and run the marker test over a filled `State`, `Card`, `LastRoll` and `Happening`, nested types too.
2. `lastRoll.freshStart` tells all of them `pot`, `tax`, `cleared` and `dear`. The whole goes to its player in `Private`; the others learn what was sold and that it was a fresh start. `own.ts` and the tools put it back, and the wording for others in `hardship.ts` follows.
3. The VAT squeeze (`vat.go:520`) and the man with a price for an honour (`honours.go`, `callOn`) are sealed only in the page (`isSealed`). Seal them on the server, by one rule that both sides share, with an id and a neutral kind. What he was paid does not go into the public log. Likewise a stranger's clues and check, what a seller said and a new partner's details: what the page no longer shows to others is no longer sent to them.
4. Answering a false letter adds a public line and answering a true one none, so others can tell them apart. One neutral line when any sealed letter comes, nothing public afterwards; gaps in `seq` and `Legacy.Saved` tell nothing either. `tellMinistry` gives two lines today: one.
5. **The log**: a credit score and what the bank charges, loans, remortgages, pension, insurance, and the tax on a sale are for their own player. What somebody buys, sells, builds and wins stays for all, and their job. Say so in `docs/RULES.md`. `Suit.Lose` is what is lost before any cover for others. The comment on `SeenHolding.RunDown` is wrong.
6. `answer` carries the id of the card it is for, and the server refuses another one. An old page without the id still works until it has reloaded.

**The page:**
7. A request for a pause or a vote to finish early cannot be seen from the whole bay on a laptop or a phone on its side: `lookWide(false)` for every layout, with a mounted test.
8. `useBrief` in `table/giveWay.ts` measures after every message. Measure through `useParts`, and let the test that forbids this draw a story and an offer and count the reads of every part.
9. `useEmblem` follows nothing again after a turn of the device. Follow again when what it measures changes.
10. `PartBoundary` in `stages/dealt.tsx` stays failed for the cards after one that failed: key it by the moment.
11. `Lying` in `ui/turn/Dealt.tsx` is a `<dialog open role="group">`, so the board's keys stop while it lies there. Make it a plain group, and let what asks for `dialog[open]` mean sheets only.
12. Two components called `Alike`, two called `Answers`, and `Choice` beside `AnswerButton`: one of each.
13. `tools/own.mjs` is a second, looser `putTogether`: use the real one, or hold both to the same cases.
14. A dream shared with somebody else is not counted as yours in `BayLabels.tsx`: go by its id.
15. Names are set apart from the text around them (`<bdi>`, and U+2068/U+2069 in accessible names).

**What H left:** a press on a thing whose slip wants settling deals its card, and not its page (`onOpen` in `Layout.tsx`); `Layout` asks whether there is anything to lay, and the two rules in `BeforeRoll.module.css` go; emblems for the cards of a present, hobby, partner, hotel, tax and VAT, in the hand of J's; on a phone the welcome to The Good Life is dealt as the card of that move and does not wait on a slip, with *Carry on* solid while it is out; letters have room on the envelope; `phoneGame.mjs` opens the flag to finish early, and `CallTime` leaves `BeforeRoll.tsx`.

## O. The film
Section 5 of the plan, O. The introduction at /about gets the table: its things, cards and book. Everything that only the film still used goes with it: `table/film.css`, the last rules of `Alike`, `DealCard` and `ChooseStage.module.css`, `RollStage`, `TurnNews`, `useTurnNews`, `EscapeNote`, `ActionPanel`, `RollButtons`, `MoneyButton`, `PassportButton`, `ui/layouts`. The film is how a stranger first sees the game, so judge it as one: is it clear what is going on in every scene, on a laptop, and on a phone both ways, with *Reduce motion*, and with a slow line? Changes of the rules are being weighed, so record nothing new by hand that the tool can write.

## P. Movement and sound
Section 5 of the plan, P, and the rules on movement in `rules.md`. Cards are dealt and put down, a stamp comes down, payday's strips and the bought thing's key go to the book, dice off the block, slips come out of things, a dream is lifted, a sheet opens out of its thing. Sounds that exist, no new files, each tied to what is seen. Only `transform` and `opacity` move; a press ends any of it and is never lost or held up; *Reduce motion* in the settings and the system's wish both give the calm column; a page in the background does not pile it up. `npm run measure` shows no more long frames than before. It has to feel like paper and weight and not like a web page: draw it in frames, look at them, and mend what floats, bounces or comes late. Nothing may take longer than the rules say, as a player sees it some hundred times in a game.
