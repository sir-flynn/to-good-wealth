# Join the kit, the maps and the first 17 finished places onto the new table

**Branch:** `claude/places-join-1`, from `origin/claude/table`. Report: `design/reports/places-join-1.md`. Read `RULES.md` and `places-kit.md` first. No pull request. Open no tunnel, publish nothing.

Everything is brought over as **files and fresh commits, never by a merge of the source branches**: older drafts in their history are refused by the map guard. Bring each over with a three-way patch (`git diff <base> <source> | git apply -3`), and commit in this order, pushing after each.

## 1. The kit
`origin/claude/places-kit` (7ef588a2), against its merge base with `origin/claude/table`. Much of what it changes outside `frontend/src/world` and `frontend/tools` is in the table already: keep the table's. The table deleted the three old layouts: do not bring them back.

## 2. The maps' own changes
`origin/life/maps` (838320e8), against its merge base with `origin/claude/joined-2`. **That branch also holds `claude/judging`, two changes of the game's rules which the owner has not agreed to. Leave all of it out**: nothing under `backend/internal/game` but the pins of places in `content/dreams.json`; nothing of `docs/RULES.md`, rows and deals, the help, or the words of the reel (only the moved Starbonne pin in `reel/moments.json`). At the end `git diff origin/claude/table -- backend docs/RULES.md` must show pins only: paste it in the report.

Known clashes with the kit: `kit/finishes/index.ts`, `kit/land/land.test.ts`, `plain/model.ts`, `plain/paint.ts`, `plain/plain.test.ts`. Keep what both sides wanted. Afterwards `frontend/world/sites.json` and `world.lock.json` equal those of `life/maps` byte for byte. **Do not change a position, `look` or `width`**, as the maps would have to be made again: that is done on another computer.

## 3. The places
Take only the folder `frontend/src/world/places/built/<id>/` and the reports, from `origin/claude/place-<name>` at these commits:

claridge-s-2 0e78a1f4, ocean-watch-2 1a4828a0, race-crew 26ea9c91, vegas-modest 04a80130, seven-wonders-2 e6ed35fb, equestrian-estate 204fe885, ancient-cities a1813f63, founders-abroad 9352bd23, starbonne-2 bd7fc75f, town-hall d3c15b41, fund-the-cure 7f564694, namesake-park a3976dc8, young-founders 745545bb, ancient-forest 35b21d10, film-festival-2 e2e55178, mediterranean-summer 02391d87, aqualot-2 d1fb2727.

Fifteen more come later and will be brought over in the same way, so **write a small script** (`frontend/tools/places/bring.mjs`, with a test) that does one place from a branch: folder, reports, and a list of what in it breaks a rule of the repository. Then:

- `claridge-s` has a function named `window` in `house.ts` and `rows.ts`: rename it.
- `starbonne` holds numbers with four decimals that the guard takes for positions: round them, with no change that can be seen.
- `vegas-modest` and `starbonne`: what is told of them has to fit places that are ours on ground that is only near the real one.
- `ancient-forest` is told without `ours: 'cabin'`. Every changed wish for `told.ts` and `dreams.json` in each place's own report: do it if it is words; list it if it is a position, `look` or `width`.
- `founders-abroad`: the real name of the campus goes out of `near` only if that leaves the maps' marks as they are; otherwise list it.

## 4. Once and not seventeen times
Several places carry their own copies of `Clay.ts`, `Solid.ts`, `Figure.ts` and `sheets.ts`. Where copies are the same or one holds all of another, put one in the kit and let the others read it. Where they differ in what is seen, leave them, and list them. Measure the page's and worker's size per place before and after: no place may grow.

The clock of a place stands still for people who have asked for less movement (`journey.ts` or wherever it is wound): horses, sea and crowd then hold still, and the picture is drawn only when something else changes. With a test.

See-through finishes that a place makes itself are taken for solid by the pass that darkens corners (`LOOSE` in `light/corners.ts` goes by name). Give finishes a mark of their own that says it, and use it where a place now borrows a name to get round this.

## 5. Proof
All tests, typecheck, both guards (also with `--since origin/main`; if that is stopped only by commits that were in `claude/table` already, say which), build, budget. Draw `door` and the sheet of each of the 17 at Medium by the place's own hour, before and after, and look at them side by side: nothing may have changed but what you meant to. Play a flight to three of them in the game with `journeys.mjs`, without maps. Run Check on the last commit and confirm its `headSha`. `TestEveryOtherRace` may be red at 80 to 81%; nothing else may.

Put in the report: a table of every position, `look`, `width`, `near` or told word a place still wants that `sites.json` does not say, and for each private home (`vegas-modest`, `starbonne`) what in the place leans on the shape of the land at the old spot.
