# The house, and changing level without a freeze, on the new table

**Branch:** `claude/scene`, from `origin/claude/table-2`. Join `origin/life/house` (5ebe108d) and `origin/life/level` (ccc0281d) into it, then mend what two reviews found. Report: `design/reports/scene.md`. Read `RULES.md` first. Other jobs work at the same time on `frontend/src/ui` (from the same base) and on `frontend/src/world/places`: leave those alone. Put no limit up and loosen no test.

## The join
1. `models/house/build.ts`: keep `HOUSE_PARTS` of the level branch, without `houseInterior`, which is gone: shell, roof, entrance, pool, terrace, garden. `beforehand.ts` and `House.tsx` share the key `house-<detail>`, so both must build the same.
2. **Git will not show this one.** After `settle()`, `understudy.ts:96` takes over any changed shape as changed in the game, and the next level's rooms come from the worker just then on the same mesh (`Rooms.tsx:60`). The old house would get the fine rooms with their frames beside its own, which is the "threads of light" that the house branch cured. Key `Furnished` by its making, so that the understudy keeps the old one. Test it.
3. `tools/house/page.tsx:67` sets `shownQuality` as well as `drawnQuality`.
4. `GameCanvas.tsx`: both `data-level` and `data-stopped`.
5. On Ultra a lost card makes `leaveTopLevel` begin a level change, at whose end `hold(false)` says `drawn`, and the table's message and the board in lines go away over a dead picture. Say `drawn` only if the context is there.
6. `framing.test.ts`: the house's imports and tests, and the table's `insetsFor`.

## Mend (the level)
7. **Waits without an end**: `settle` in `change/preparation.ts`, `meetShaders.ts`, `ShaderWarmth.tsx:68-76` and the queue in `compile.ts:39` wait for ever for one shader that never says ready. One limit for the whole of `prepare()`, after which the picture is shown anyway; a limit for each entry of the queue; all waits end on `webglcontextlost`; a sky map that fails does not loop. Test with a shader that is never ready, at the first load and at a change.
8. **An abandoned level's finish is still made first**: to High and back to Medium makes all of High's passes before Medium's, and some are never let go. `compileFor` asks a `wanted()` just before it begins; pass it from `compileFinishing`, `useFineGlobe` and `usePrepared`.
9. `npm run levels` passes when drawing stops for good: count the time since the last picture when reading, want a picture after the level is shown, add a step to High and back before it is ready, and note a shader that is deleted before it is ready.
10. `pieces/picker/Studio.ts:68-76`: let go of the context on every early way out and on an error, and ask `wanted()` within the loop. Test.
11. `ShaderWarmth.tsx:52-60` welcomes what joined after the last round too: only what was prepared. `backlog.ts:34-44`: a limit for each watcher. After a restored context, `shapes` and `pictures` begin afresh. `LevelGate.tsx:32` logs its error.

## Mend (the house)
12. `CameraRig.tsx:46`, `framing.ts:119`: taking hold just after pressing the house measures from a point that the camera has not reached. Use `houseReach` only once the target has arrived.
13. Causeways wait up to 1.4 s behind the rooms in the same worker: let the nearer work go first, or make the rooms in pieces that let others in.
14. The daylight (`sunlit.ts`, `throughWater`) has not been timed on a card, and a laptop that plays Medium at 16 to 23 ms leaves it at 24. Look for what costs most in it by counting work for each dot at Medium, make it cheaper where nobody sees the difference, and say what you changed. The owner's laptop measures it after you.
15. `frontend/undefined/` in `.gitignore`.

## Proof
`levels`, `resize`, `stage`, `smoke`, `smoke:phones`; the house drawn by day and by night at Low, Medium and High before and after, side by side; all tests, types, build, budget, guard. Check on the last commit with its `headSha`, all green but `TestEveryOtherRace`. The report goes through the points one by one.
