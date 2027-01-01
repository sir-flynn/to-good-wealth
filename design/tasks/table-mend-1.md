# The table, mends to the shared parts after the review of wave 1

**Branch:** `claude/table-mend-1`, from `origin/claude/table`. Report: `design/reports/table-mend-1.md`. Read `RULES.md` and `design/table/{rules,plan}.md` first. No pull request. Paths are under `frontend/src`.

Seven other jobs build the pieces H to N at the same time (who owns what: `design/table/owners.mjs`). **Touch no file of theirs**; `ui/turn/Waiting.*`, `ui/turn/TurnBar.*` and `ui/players/` faces that N to H own among them. Keep the signatures of shared parts, or add to them only. Small commits, as they will be joined with seven others. Each cure needs a test that fails without it: effects do not run where a test only renders to a string, so mount these.

1. **A failed early fetch reloads the page** (`part.ts`, `newRelease.ts`). Vite sends `vite:preloadError` before `.catch` swallows the promise, so `mend()` begins and reloads in mid-game or while a name is typed. What is fetched beforehand and fails must not count as missing; `preventDefault` on the event while it is fetched beforehand, and mend only when the part is wanted. The listener is `once`: see that a swallowed event does not use it up. Once a page is truly missing, also wait for an open move or haggle, not only an open dialog, where that can be known. Test with the event itself, and once in a browser with the file blocked.
2. **Words on a paper keep their old scroll, and nothing shows that there is more** (`ui/turn/MoveParts.tsx`, `ui/table/PaperCard.tsx`, `MoveCard.module.css`): with a paper inside, `.words` scrolls and not `.content`. `PaperCard` needs its own ref, `useMoreBelow` and the reset when what is told changes.
3. **Folding a card on an upright window loses the keyboard both ways** (`ui/table/Edge.tsx`, `Layout.tsx`): the same as `BayStrip` does.
4. **Sheets do not open with the focus on their title**: React's `autoFocus` does nothing on a heading. Focus it after `showModal()` in `ui/common/useDialog.ts`, and have `tools/table/keys.mjs` check where the focus begins, for every sheet, before it moves it.
5. **Notes beside a paper card have no ground** (`MoveParts.tsx`, `MoveCard.tsx` and its CSS): what was missed, the seconds left and the line of cash lie as light words on the board. Give them a dusk plate when the card holds a paper, from `MoveCard`, without changing `Waiting`.
6. **The bars on the Shares thing** (`ui/table/faces/shares.tsx`): companies with fewer reports are laid on the oldest bars. Count from the end.
7. **Players on the podium** cannot be opened on a laptop (`ui/over/EndSeats.tsx`, `Results.tsx`): keep the button on the outline.
8. **Settings opened in the finale** vanish when the results come: hold that state above both pages.
9. **Your own row says "What they run pays"** (`ui/players/PlayerRow.tsx`): as in `PlaceCard.tsx`.
10. **Measuring after every render** (`MoveCard.tsx`, `ui/common/useMoreBelow.ts`, `ui/table/useStill.ts`): observers are built again and the page is laid out for each message. Measure it with a slowed processor during a long game with bots, then give the effects what they depend on.
11. The unused `_closeUp` in `scene/camera/insets/before.ts`, and other dead code: list every file and export that nothing reads any more, and take away what no piece of H to N owns.

Proof: all tests, typecheck, build, budget, `npm run table` at all sizes, `keys.mjs`, whole games on the laptop and upright, and Check on the last commit (confirm its `headSha`). `TestEveryOtherRace` may be red at 80 to 81%; nothing else may.
