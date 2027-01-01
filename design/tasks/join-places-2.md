# Bring the last places onto the new table

**Branch:** `claude/places-join-2`, from `origin/claude/places-join-1`. Report: `design/reports/places-join-2.md`. Read `RULES.md`, `join-places-1.md` and `design/reports/places-join-1.md` on that branch first, above all its last section, and work in the same way: files and fresh commits, no merges, no pull request, nothing published.

**If Check of places-join-1 is still running or has gone red**, go on all the same; take in whatever is pushed there later (rebase or cherry-pick), and mend what is red if it is not mended there.

## The places
`alpine-winter-2` e1add3db, `photo-safari-2` 34f891ed, `the-balmoral-2` 243198a2, `fairway-tour-2` 352368a7, `invisible-house-2` 32cff411, `island-escape-2` 048f36eb, `city-farm-2` 64ad605e, `raise-the-roof-2` 6cf6b41a, `stadium-box-2` b3cfa9c3, `grandvenor-house-2` 8d5ea735, `queensdown-house-2` 0c4a921f, `childrens-library-2` a951b50d, `year-of-jets-2` a1bb40c8 (branches `claude/place-<name>`).

`finca-cortesin-2` and `lake-cabin-2` follow. When you are done with the thirteen, read this file again on `origin/life/tasks`: what stands under "Later" then is yours too. If nothing stands there, finish without them and say so.

Known beforehand:
- `invisible-house` imports `three/examples` in `life.ts` (use `merged` of `kit/merge.ts`) and holds four-decimal numbers; so does `grandvenor-house`.
- Low must open and be drawn for every one: two shader pieces that took the kit's place have shut out a level before.
- Words: `raise-the-roof`: "The real place. The new roof is our own idea: the true church has none." `alpine-winter`: `plot('A winter in the Alps','Zermatt, Switzerland',{town: ALPINE, firs: 0.85})` or what has the same effect now. The private homes (`invisible-house`, `queensdown-house`) say what the first two say now. `grandvenor-house` stands on true estate ground at an invented spot: see that what is said of it is true.
- `alpine-winter` wraps `to.add` to lay snow on the map's roofs, and takes the part called `ground` out of the model: give the kit a proper word for each, if it is small. `island-escape` and others cover the sea with a sheet of their own while the kit's is drawn under it in full: let a place say that it has the water, and leave the kit's out then.
- `queensdown-house` has lines for less movement of its own: the clock of `places-join-1` does that now.
- Finishes are drawn in the order in which a place first names them: what is built before the trees that it hides. Check that order in every place, the seventeen too, and mend it where it costs nothing that is seen: many are slow on a weak graphics card for that.

## Proof
As in the first task: everything drawn before and after at Medium, arrivals at all levels and on an upright phone; limits of memory and download for every place, with a table; tests, types, both guards, build, budget; three flights in the game; Check on the last commit with its `headSha`. The report has the same two tables: what the places still want, and what the homes lean on.

The way home from a place may not pass through or close before what the place has built (seen at `claridge-s`): see whether the sum that leads the camera in can keep clear of it on the way out as well, for all places, with a test.

## Later
- `lake-cabin-2` 868c252a. Its `still.ts` mirrors the place by changing `userData.finish` and hanging on `onBeforeRender`: leave it so, but see that leaving the place and a lost graphics context let go of all that it holds.
- `finca-cortesin-2` 644449f6.

That is all: with these two every place is in. The count in `places.test` or wherever it is held has to say so, and no dream may still have a made place in place of a built one.

**The studio on true land.** `tools/studio.mjs` hands a place only the maps that carry its own name (`only`), so those that lie in a neighbour's wider maps cannot be opened: `city-farm`, `stadium-box` and `grandvenor-house`, which use maps of `claridge-s` and `year-of-jets`. Take all maps that the place's own site file names, with a test. The game itself is right.

## The maps have moved on
`origin/life/maps` is finished at `2bba39d8`, with a green Check. Bring over what changed since `838320e8` (`git diff 838320e8 2bba39d8`), as you find it there: lists, lock, guards, hooks, workflows, baker, and the pins in `dreams.json` and `moments.json`. Nothing of the rules is in it. The spots and looks of public places that the first report wished for are met by it; `island-escape` stays as the list has it (look 258). The four homes now face as their houses were built, so no `TURN` changes. Afterwards `sites.json` and `world.lock.json` are equal to those of `life/maps` byte for byte.

Places are also being mended on their true land, on a computer that has the maps: `origin/life/places-true`. Leave that branch alone: its changes are carried over to yours afterwards. So commit each place's folder by itself, and keep what you change in a folder small.
