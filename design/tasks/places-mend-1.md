# Mend the joined places after two reviews

**Branch:** `claude/places`, made from `origin/claude/table`. Its first commit holds the whole tree of `origin/claude/places-join-2-clean` (6a06a90f) as ONE new commit with a plain message: `git checkout -b claude/places origin/claude/table`, `git rm -rq . && git checkout origin/claude/places-join-2-clean -- .`, then step A1 and A2 **before** that first commit. No merge: that branch's history must not come along. Report: `design/reports/places-mend-1.md`. Read `RULES.md` first. No position of a private home, old or new, goes into a report, a message, a comment or a test: tests use made-up homes.

## A. Privacy, first
1. `design/reports/places-join-1.md`: the table of pins under "The maps" goes, with every number in it: "four pins changed" is enough. Look through all of `design/` for other positions of homes, and take them out.
2. In `places-join-1.md`, `places-join-2.md` and `frontend/tools/world/bake/README.md`: no names of branches or hashes that hold older lists, and nothing on how old lists narrow a search.
3. `guard.mjs` looks for positions only in lists in JSON. In every text file (Markdown, TypeScript, Go, anything), a pair of latitude and longitude within a few kilometres of a listed home that is not the listed spot itself is refused. It says file and line, never the numbers. Test it with a table in Markdown.
4. A push to **any** branch that places a home more closely than a kilometre fails in the hook, and the commits being pushed are read, not only the files that are checked out. "Elsewhere than the list has it now" stays a warning on branches.
5. `guard.mjs:238`: `oldSpotsSince` returns early unless one of our own lists changed too, so a copied list that comes alone passes. Return early only when nothing was brought. A test whose range holds the copy alone.
6. The local hook may be given a file of private names outside the repository (an environment variable or git config names it): if it is there, the pushed text and messages are searched for them, and the hook says file and line only. Never on GitHub, and nothing of the path in the repository.
7. `npm test` and the studio say in one line when `core.hooksPath` is not set in a clone. Not in CI.

## B. What is said to players
`queensdown-house` has invented hills out to 1,500 m, and the true land only from 2,700 m, so "the land and its picture from the air are real" is not true of it. Give it words of its own, in `plain/told.ts` and in the credits (`scene/world/words.ts`), and let `plain.test.ts` hold each home to what is true of it. `starbonne` and `vegas-modest` also lay an invented city, sea or mountains far off: say so in few words.

## C. Engineering
1. **`lake-cabin/still.ts`** draws its mirror inside the last render, when the shade of the corners already belongs to the main camera (see the comment in `light/picture.ts` and what `invisible-house/glass.ts` does): reflected banks get dark marks from other parts of the screen at High and Ultra. Draw it in the mirror step of `drawPicture`, before the corners are found.
2. The same mirror is drawn when the lake is behind the camera or kilometres away. Give it the kit's test of view and distance. Best is one way in the kit for a place to say "this water is a true mirror, leave these out of it", by marks on parts or finishes and not by names and regular expressions. `invisible-house` uses the same clipping as `light/mirror.ts`: one copy.
3. **`bake/clearway.mjs`** tests the door of a place made from its pack alone, which no place uses any more. Test the built place's own door on its own ground, with the real `plotPath`, for the archive step and as a test on the stand-in.
4. **`journey/path.ts:92`**: where no rise of 64 degrees or less clears what stands there, it flies through the first way. Take the way that leaves least uncleared, and have the check of point 3 say so. Tests with a tower behind the door.
5. **`tools/budget.mjs`** follows static imports only, so `plain/making` and `gleneagles/making`, which the worker fetches by itself, are counted nowhere. Count them, with a line of their own at what they weigh plus no more than 10%.
6. **`built/trying.ts:156`** returns before its tests of finite numbers on a full pack. Test them there too, and on odd land: a cliff, a flat of one height, a hole without data.
7. `place.ts:249`: the bytes of a place leave out corners, the lake's mirror and the mirrors of `invisible-house`. Let whoever makes one report it. Hold the limits of memory against the true sum; if one is over, say so, and do not raise the limit.
8. Bare `.replace` on shader text (`finca-cortesin/finishes.ts:93`, `photo-safari/finishes.ts:110`, `fund-the-cure/finishes.ts:138`, and any other you find): the kit's `patch`, which throws.
9. `load/maker.ts`: `signal.throwIfAborted()` in `ask`, and `onmessageerror`.
10. `bake/spots.mjs` `withPin`: throw when a file that holds the id is unchanged.
11. One shared `smooth`, `drawn`, `noise.ts` and `shapes.ts` in the kit in place of the copies. **Leave these folders alone in this point**, as they are being changed elsewhere: `childrens-library`, `island-escape`, `fairway-tour`, `alpine-winter`, `film-festival`, `raise-the-roof`, `city-farm`, `grandvenor-house`, `the-balmoral`. List what is left in them.
12. Every shader of every place is really compiled somewhere in Check (a browser that draws each place once at Low and at High and fails on any error or warning of the card), if that takes no more than about ten minutes. Otherwise say what it would take.

## Proof
Everything drawn before and after at Medium, and the arrivals at all levels: nothing differs but the lake's reflection, where you show both. All tests, types, guard, build, budget. Check on the last commit with its `headSha`: all green but `TestEveryOtherRace`. The report goes through the points one by one.
