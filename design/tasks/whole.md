# whole: the game and the world in one

Branch `claude/whole`, from `origin/life/game`, which is the finished game: quarters, landmarks, the last money, tips, other words, the speech, and how well you chose. Onto it comes the world: the new board, the towns, and the journeys through the globe. The two have grown apart since `life/release`.

**Join these, in this order, each as a merge of its own**, and look at what the pieces do to each other as well as at what git calls a conflict:

1. `origin/claude/board-mend`, with the world and the board. Ready now, and the largest step.
2. `origin/claude/towns-mend`. Ready now.
3. `origin/claude/towns-on-board-mend`
4. `origin/claude/town-changes-mend`
5. `origin/claude/journeys-mend`
6. `origin/claude/phone`

The last four are still being built. Each is ready when its report is there: `design/reports/<name>.md` on its branch. Finish the first two, tested, and then look every few minutes. Take whichever is ready next, unless it needs one that is not. Join `origin/life/game` again at the end, as it goes on too. If a piece has not come three hours after you began, finish without it and say so.

**The rules for joining**
- For whatever the game does (rules, cards, panels, tests of whole games, `tools/smoke.mjs`, `serve.mjs`, `player.mjs`, `check.yml`) `life/game` is newer. For the scene, the camera and the world the others are. Keep what both sides meant, and never settle a conflict by dropping one side's work.
- The reports in `design/reports/` and `design/mock-up/reports/` say what each piece needs from the next: read them all first. Above all: `isWide()` and `hidden` in the report on `board-mend`; what counts as busy; who holds the camera; `setOff` in `SeeWhere.tsx`; `townSeed` from the server, with `characterOn(street, seed)`; hotel guests from `player.residency`.
- What was built since on the one side has to work with the other: the speech for a gift, landmarks, quarters and works on property, on the new board with its new places, camera and shadows; tips, which speak of turning the board, and of the globe; the last money and the results, with towns and journeys about; the reel.
- Both sides fetch things and have a budget. Never raise a limit: find what can be fetched later or made smaller.
- Take no reports, notes or tasks out. `design/mock-up/` stays until the end.

**Then see that it holds together.** Play whole games in a real browser drawn in software, on the three sizes, through a dream, a hotel, a landmark, a gift, a vote, the last money, the podium, the results and a rematch; and in Firefox and WebKit as Check does. Watch the console, the server's log, and the memory from the first game to the third. Every job of Check has to pass on the last commit. `simulations` and `game` failed on the world's branches only because they lack what `life/game` has.

Report in `design/reports/whole.md`: what was joined and at which commits, each conflict that was more than words and how it was settled, faults that only the joining showed, what was looked at, and what is left. Write down what is still to be seen on a real graphics card with the real maps.
