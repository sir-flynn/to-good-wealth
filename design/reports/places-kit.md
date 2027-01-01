# places-kit: the kit for places, and the White House again

Branch `claude/places-kit`, from `origin/life/places`, with `origin/claude/joined-2` merged in first as the task says.

## For the owner to decide

**The job `frontend` of Check is red, and I left it so.** The guard of the maps that came with `joined-2` also reads every commit that is not on main yet. It
refuses seven early drafts of the White House in the history of `life/places` (in `ffb3c197`, `a921a2ed` and `81ead19d`). They had the drive, the fence and the grounds as long
lists of points, and were drawn anew since. In the files as they are now it finds nothing.

- The task says that nothing the guard refuses now may pass, and history may not be rewritten. So only you can settle it. From the numbers I cannot tell
  whether those lines were drawn by eye or read from a map.
- If they are ours, put these into `LOOKED_AT` in `frontend/tools/world/guard.mjs`: `c6fd65ffbb1a5d544c1e553bc2d15fb35f8e3c09`,
  `38f8c927b0e823e00c0b6bdf5d83b3927b0e0a39`, `7d2f58d44a61084599ad0272c476dbf41c4175fc`, `d8139cc73624b8227c344701698af58dfdcac06b`, `19185fff06f50a83aa05ea1ae70f075de248d93e`,
  `c87af9f914dfb44df5a90d8aa633bea2e9784a71`, `95b2caeec429621ad89b5f9f7e6275895020e94f`. If not, bring the places to main as one new commit.
- **Every branch that has both `life/places` and `joined-2` in it will meet this**, with any place that is merged later.
- The build and the budget come after the guard in that job, so Check does not reach them. Both pass here.

## For whoever joins the places

The thirteen place branches that were there on the last look merge without a conflict and pass the type check with this kit. I read and type-checked them, and ran none. The new rules stop four:

| Branch | What to change |
|---|---|
| `place-claridge-s` | A function called `window` in `house.ts` and `rows.ts` needs another name |
| `place-invisible-house` | `life.ts` imports from `three/examples`: use `merged` from `kit/merge.ts`. Numbers with four decimals, as below |
| `place-grandvenor-house`, `place-starbonne` | Numbers with four decimals in a home. Those I looked at, in the invisible house, are whole turns (`Math.PI * 2`), the golden angle and figures in shaders (`9e-4`), but the rule cannot tell them from a position |

No branch had a list of spots that the stricter guard refuses. The longest file has 39.

## The kit

| Asked | Done |
|---|---|
| Borrowed maps | The studio reads the place's own file, uses the maps it lists, and names any that is missing for that level. With a test |
| Starter house | A roof with an underside, a fascia and boards at its gables |
| `docs/PLACES.md` | One-sided faces, each front by day, the near ground, homes, the tripwire, Low |
| Low | Less of a low sun on ground, leaves and hedges, and no glare on anything flat: that glare was what turned grass brown and drives red. The heart of a crown ends in leaves, at every level and for no triangles |
| Homes | `--new` begins one with other words and bare ground. The tests fail for true-looking land, for a latitude or longitude, and for four decimals, and name each. `country.invented` holds made-up water and trees. Roofs near a home, which are not drawn, no longer lift the camera |
| A folder is code | `npm run world:folders` parses each file. It runs before `npm test`, in Check, and before the studio draws. Also refused: the loaders of three.js, timers, `constructor`, links |
| The guard | In `places/built/`: more than 60 spots in a list or 240 in a file, lists with the corners of a building, packed numbers. Photographs only in `docs/images`, `design`, and the page's own folders |
| The studio | Plain names only, no pictures of true land in the repository, a cache that goes when it ends |
| Corners and mirror | Skipped beyond 1,200 m. The mirror is drawn only for water of its height, in view and nearer than 150 m, without people, flowers and far woods. The mirror comes first and carries no shade, with a test of the order. Their shaders are made ready beforehand |
| Figures | The studio and the page of the places count everything a picture takes |
| Tests of places | Each level built once, on the stand-in and on a full pack; finishes at every level; all three files demanded; four files side by side; `PLACE=<id>` for one. About 3.5 s for the White House with twice as much tried |
| Budget | Weighs all that a place fetches beyond the worker, names the heaviest, and fails when a folder is missing |
| The rest of the list | Pictures of a place's own finishes are freed, and `keep` frees anything else. Hedges in the full pack. Direct tests for `raiseOver`, `overRoofs`, `viewOf` (now `viewFor`), `paintMade`, `createMirror`, `createCorners`. Dead names gone from `LOOSE`, which lacked two that it needed |

New for everybody: smaller flowers with green between, `hand.sides`, which keeps a hand off a neighbour's roof, `mixed` towns, and parapets with backs.

## The White House

- **North:** a fence on its low wall, stone piers at the gates, a pavement with lamps, a kerb and the pale avenue. A new view, `avenue`, looks through the fence.
- **Porch:** a darker wall and ceiling, so that the columns stand out by day.
- **Turned 135 degrees:** the grey roof was never in the stand-in. I think that it is a guards' house beside the grounds, and now leave out all houses there. **To be seen on the true land.**
- **Turned 90:** the hand comes in to 92 m there, and the parapets have backs.
- **`porch`:** the cars stand farther off. Nobody is nearer than 20 m to a view.
- **Phone:** no lamp before the door, and `mall` has an upright view.
- **Neighbours:** tiers of columns with beams before a dark wall, and a long colonnade for the Treasury. The blocks behind differ in bay, storey and roof. Their sizes now come from public words or by eye, and the comment says which.
- **Far bank:** dark uneven woods that pale with distance, thicker haze, water that takes the sky. The stand-in has made-up water to show it. **The shore itself is the map's, and is to be seen on the true land.**
- The East Wing is as it was.

| Triangles | Low | Phone | Medium | High | Ultra |
|---|---|---|---|---|---|
| The whole, on the stand-in | 91,916 | 121,946 | 365,436 | 365,436 | 365,436 |
| The whole, on a full pack | 118,012 | 144,338 | 413,359 | 413,359 | 413,359 |
| One picture from `door`, before | 94,405 | 112,851 | 317,158 | 479,087 | 795,957 |
| One picture from `door`, now | 87,655 | 113,313 | 315,277 | 474,296 | 740,481 |
| One picture from `north`, before | 94,308 | 113,642 | 336,326 | 498,032 | 833,960 |
| One picture from `north`, now | | | | 493,069 | 493,069 |

On a full pack every level is within its limit, but Low has only 2,000 left of its 120,000. It was 123,058 before. Worker code 28.2 KB of 40, page code 1.5 of 8.
**No graphics card was to be had, so nobody knows yet whether Ultra is under its 31 ms.**

## Gleneagles, before and after

Drawn from `life/whole` and from here on the invented land, at Medium and High, from the same spots: `door`, `garden`, `avenue`, `restaurant`, `hills`, `above`, `arrive`, `loch`.

- **Kept, as plainly better:** windows, whose bars and blinds were broken into dots here, are whole. Hedges have leaves. Flowers have green between them.
- **Mended:** the grass had lost its grain close to, and has it back.
- **Hardly seen:** the new firs and broad trees, as few trees stand on that land. They and the trees that give way need a look on the true land.
- `detail.ts` and its test no longer say that it is exactly as it was approved.

## The two checks that failed now and then

- **`world`, `4 !== 2`:** `joined-2` has the cure. The open list began on the likely place by itself and used up its tries before anybody had asked. That scene is in the job `journeys` now.
- **`journey`, over 300 s:** `joined-2` cured the half where the clock of a turn calls the player home on the way. The other half was left: the clock may also run out between the arrival and the press of "Back to the board",
  and the test then waited for a button that had gone. It now presses only while the button is there, and goes again if the clock was first. Seen to pass here.

## Looked at

In Chromium drawn in software, by day and at dusk: every view at Low and Medium at 1366x768, the phone at 390x844, and at 844x390 at dusk; `door`, `pool` and `north` at Ultra; turned all the way round at Low and Medium. All good
after mending. Long names, the keyboard and less motion were not tried again, as no panel has changed.

## Checks

Here `npm test` (3,409 passed), `npm run typecheck`, `npm run world:guard`, the build and the budget pass. I changed nothing in Go.

**Check is still running on the last commit as this is written; what it says will be put here.** So far `frontend` is red for the guard above, and `simulations (every other race)` as expected.

## Left

- The true land, for everything above that says so. The sizes at Low and Medium are to be counted there again.
- A graphics card, for the times of Ultra and High.
- The corners of the far water are as round or as square as the map has them.
