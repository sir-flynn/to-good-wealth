# places-kit: what the judge of the White House still asks for

Base: `origin/life/places`. Your branch: `claude/places-kit`. Read `docs/PLACES.md` first. Some thirty people build places from this base at the same time, each in a folder of their own: **change what is shared so that their work still fits**, and never rename or take away what the kit offers.

## Shared, first. Push it as soon as it is green
1. **The studio on true land drops borrowed maps.** `listWorld` in `frontend/tools/world/plugin.mjs`, called from `tools/studio.mjs` with `only`, keeps only files whose names begin with the place's own id. Places that borrow wider maps then fail ("The place lies in too few maps") or lose their far land without a word. Read the site's own file, use the maps that it lists, and name any that is missing. A test with a place that borrows.
2. **The starter house of `--new`** has eaves without an underside. Give it a soffit and a fascia.
3. **`docs/PLACES.md`**: one-sided faces; look straight at each front by day; the map's ground is never the foreground; there are briefs for homes too, with an invented house.
4. At Low: the sun on ground and leaves from behind must not turn grass brown and drives red; the solid core of a near tree must not show.

## The White House (`built/top-table`)
5. North side: the iron fence on its low wall with stone gate piers, a crisp pavement, kerb and pale avenue, the lamp on the pavement.
6. North portico, straight on: a darker wall and ceiling within, so that the columns stand out, by day as well.
7. Turned 135 degrees: a grey tiled roof pokes up at the foot of the picture. Find it and clear it.
8. Turned 90 each way: bare roofs of the neighbours fill the foot. Bring the hand in there, or lift it. Parapets need their backs.
9. `porch`: the nearest car is a poor thing. Move it, or make it well. People at least 20 m from any view.
10. Flowers near the lens read as torn paper: smaller heads, more of them, green between, several tones. Others will plant the same ones.
11. Phone: a lamp stands before the door in `lawn`; `mall` needs an upright view.
12. The west office: real tiers of columns before shade in its middle and corners; the Treasury a proper colonnade. The blocks behind with more kinds of bay, storey and roof.
13. The far bank: soft shore, dark trees, haze, water the colour of the sky.

The East Wing stays as it is until the owner has said otherwise. Ultra took 31 ms where Gleneagles takes 22: look for what can go without being missed.

## Two checks that fail now and then
`world` with `4 !== 2` in the scene where maps cannot be fetched, and `journey` waiting over 300 s where a player is called home. `origin/claude/joined-2` may have the cure of the first: merge that branch first and see. Find the cause of what is left; do not only run them again.

Check has to be green but for `TestEveryOtherRace`. Report in `design/reports/places-kit.md`.

## From the security review. Shared, so do it with part 1
1. **Homes.** For a site that is somebody's home, `--new` writes another header into `measures.ts`: invent everything; no source, true measure, position or name. `built.test.ts` fails for a home if `country` has houses, streets, areas, water or sea of the map's kind, or if the folder's text has a latitude, a longitude or a number with four or more decimals. If a brief needs invented water or trees, give `country` a way to say so that cannot be taken for the true land. `docs/PLACES.md` asks for the slope of such land only in round steps (5%, eight points of the compass). The comment at `studio.mjs:40` is untrue: mend it. A test that a built home still shows no true houses, streets or trees.
2. **A folder is code with full rights.** A check that reads the folders under `places/built/` as text and runs before the tests, in Check and in `npm test`: only `.ts` files, imports only from `three` and from within `src/world/places`, and none of `import(`, `fetch`, `WebSocket`, `Worker`, `eval`, `Function`, `globalThis`, `window`, `document`, `process`, `localStorage`, `sessionStorage`. Say in `docs/PLACES.md` that it is a tripwire and not a fence: read a stranger's folder before you run anything.
3. **The guard of the maps** refuses, under `places/built/` only, long lists of literal spots in `oval([…` or `at: […]`, and long base64. Take the limit from what an honest place needs, `top-table` among them: about 24 may be too few for trees or lamps set by hand, so look at what the others are pushing (`origin/claude/place-*`) before you choose, and tell outlines of buildings from a row of lamps. Make it stricter only; nothing that it refuses now may pass.
4. **The studio:** names of views and ids by a pattern of letters, digits and dashes; `--keep` inside the repository is refused when `WORLD_DIR` is set; its cache goes in `workFolder()` and is removed at the end. The guard refuses `.jpg` and `.png` outside the folders of our own pictures.
5. The sizes of the two neighbours in `top-table/neighbours.ts` come from public sources or by eye, and the comment says so.

## From the engineering review. Shared, so do it with part 1, in this order
1. **High draws the scene twice and Ultra up to three times, and no tool counts it** (`place.ts:232-236`, `light/corners.ts`, `light/mirror.ts`). Skip both beyond about 1,200 m, with the corner shade white when skipped. Skip the mirror unless water near `uMirrorY` is in the camera's view and near. In `tools/places/studio.ts` and `page.ts` set `gl.info.autoReset = false` and reset once a picture, so that the figures are true.
2. **Ultra:** `mirror.draw` runs before `corners.find`, so walls in the mirror carry the shade of the last picture. Give `corners` a white state for it, and a test of the order.
3. The shaders of corners and mirror are made ready in `warm()` like the others (`compileAsync`), and the last unseen picture goes through `draw`.
4. **The budget test passes places that are too heavy on true land.** `top-table` has 95,132 at Low on its stand-in and 122,488 on the largest pack of the repository, over the 120,000. Build each folder on a full pack too, and demand a `country.ts`. Lighten `top-table` at Low.
5. Names of finishes are checked at every level, not at Ultra alone: a misspelt one that only small screens use stops the place from opening there.
6. Every folder has both `shown.ts` and `making.ts`, held by a test from both lists.
7. `tools/budget.mjs` weighs what each `making-*` imports beyond the worker as well, names the heaviest, and fails when it has found fewer than there are folders. With a test.
8. `built.test.ts` takes 3.6 s for one place: build each level once and keep it, and let a variable choose one folder. Thirty have to stay bearable: split them over files or workers.
9. Textures of a place's own finishes are freed, or `kind.ts` says that there are none. Hedges in the test packs. Direct tests for `raiseOver`, `overRoofs`, `viewOf`, `paintMade`, `createMirror`, `createCorners`. The dead names in `LOOSE`, and the comment in `built/kind.ts:46-48`.
10. **Gleneagles has changed**, which the owner had approved: new firs, broad trees, hedges, ground, and trees that vanish as the camera turns. Keep what is plainly better, and draw it before (`origin/life/whole`) and after at Medium and High from the same spots. Say in the report what is different, and mend what is worse. Correct "exactly as it was approved" in `detail.ts:40` and its test.
