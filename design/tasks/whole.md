# The whole: one version with everything in it, cleared out

**Branch:** `claude/complete`, from `origin/claude/table-mend-2`. Report: `design/reports/complete.md`. Read `RULES.md` first, then the reports named here. This is the version that the owner will play, and then the one that is published. Nothing may be lost on the way in.

## 1. Join, in this order, with types and all tests after each
1. `claude/table-film` (report `table-film.md`; its section 14 of the plan).
2. `claude/table-motion` (`table-motion.md`).
3. `claude/scene` (`scene.md`): the house and the change of level.
4. `claude/sounds-2` (`sounds.md`, `sounds-2.md`). The owner chose every take by ear: the files stay byte for byte.
5. **The places:** the branch named in the prompt or, if none is, `life/places-2`. Bring the difference from `origin/claude/table` over **as files in one fresh commit, never by a merge**: no history of maps or homes may come along. `git diff origin/claude/table -- backend/internal/game/content/dreams.json` must show pins only.

Merge 1 to 4 with git. Where two did the same thing, one way stays. Leave out `origin/claude/judging` and `origin/claude/packs` unless the prompt names them.

**Look for what git does not show:** what the film or movement calls and the mend has renamed; `Seen` and `sealed` against every part that reads other players; the film laying a card by itself; the board's "drawn" and "stopped" against a level change; the camera in the house against the camera round the whole bay and on a journey; a place visited while the level changes; the worker that now makes rooms, causeways and places.

## 2. Q, clearing out (section 5 of `design/table/plan.md`)
Take away `covered` and `lines` in the store, `useCrowded`, `useLongRead`, `useMoreBelow`, `atPost`, `HeadlineProgress`, the visible half of `DreamReady`, the old name `ActionPanel.module.css`, and whatever nothing uses: find it with a tool, not by eye. `docs/DESIGN.md` and the README tell of the table as it is now. `docs/RULES.md` only where it says how something is shown. A search for each old name finds nothing.

The table stands at its limit of 142.2 KB and may go over with everything in. Take out or fetch later what the first turn does not need; the limit stays.

## 3. Proof
- `npm run table -- --keys` at all sizes. Look at the sheets yourself: one table, one hand.
- Whole games to the podium at 1366x768, 1920x1080, 390x844 and 844x390 with the real board; `smoke`, `smoke:phones`, `smoke:bots`, `levels`, `resize`, `stage`, `world:shaders`, the journeys; a player that buys, haggles and borrows; the film from beginning to end on a laptop and a phone both ways.
- A game saved by `origin/main` opens, or is refused kindly, as the rules for releases have it.
- All tests, types, build, budget and guards, also with `--since origin/main`. Check on the last commit with its `headSha`: all green. Only `TestEveryOtherRace` may be red, and not even that if `judging` is in.
- The report: what was lost or changed by joining, weights before and after, what was looked at and what was not, and a list for the owner's laptop of what only a real card and the true maps can show.

## Notes since this was written
- `table-mend-2` (546f80c4), `table-motion` (f7279d7d) and `scene` (ca70eee5) are whole in code, with their last runs of Check still going. Begin, and before you finish fetch once more and bring in whatever they mended.
- **Less motion:** the system's wish is what a game begins with, and a player who sets *Reduce motion* in the game, on or off, is obeyed from then on, as it was before. Do not turn it on again at each opening. Test it.
- **The stamp** may have a curve of its own that gathers speed and lands hard, within its 180 ms: everything else keeps the one of the rules. Put it in `design/table/rules.md`.
- **The film gets the movement too**, now that it has the real table: cards dealt, cash changing, the passport stamped. Watch it from beginning to end after that.
- **A fresh start:** keys and shares slide off the table, as the rules have it, by what `freshStart` tells each player now.
- **`life/places-2`** is still being worked on by somebody with the true maps and a card. Join places last, from what it holds then, and say in the report which commit that was. Theirs are the folders in `frontend/src/world/places` and `places/kit`: change nothing there but what the join itself needs, so that later commits can be brought over.
- `design/reports/sounds-2.md` is in; the owner has heard and chosen.
