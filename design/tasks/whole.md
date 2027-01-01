# The whole: one version with everything in it, cleared out

**Branch:** `claude/whole`, from `origin/claude/table-mend-2`. Report: `design/reports/whole.md`. Read `RULES.md` first, then the reports named here. This is the version that the owner will play, and then the one that is published. Nothing may be lost on the way in.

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
