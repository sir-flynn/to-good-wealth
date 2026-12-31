# What the reviews of the whole left to do: report

Branch `claude/review-mend`, from `origin/claude/whole` at `c976b08`. All ten points were true of the code, and all are done.

| | What is done | Where |
|---|---|---|
| 1 | The sheet of an upright phone folds for a town that the player asked to see. "Show the move" stays at the bottom, brings them home and opens the sheet, and any other way home opens it too. On its side nothing needed to fold. **I added one:** when the game itself takes a player to a new building, the building stood behind the sheet as well. There the sheet stays, as they may be reading it, and the camera shows the town above it | `PortraitLayout.tsx`, `insetsForTown` in `insets.ts` |
| 2 | What a card shows by itself now ranks lowest. It waits while the player is at a town or looks at the whole bay, and is shown afterwards if the card is still up. A dream they press keeps its rank, and no longer goes when the card does | `showDream` in `store.ts`, `useDreamInView.ts` |
| 3 | `npm run towns:table`, in the `world` job, plays the start of a real game of two. It goes to both towns and fails if there is no green ground in the picture. `PartBoundary` says in the console what it caught | `tools/towns/table.mjs` |
| 4 | "The towns could not be fetched", with "Try again", which goes to the same town | `useFetched.ts`, `guide.ts`, `TownBar.tsx` |
| 5 | The button is disabled and says "The connection is lost", and so do the buttons in the list of players. Somebody at a town when the line goes comes home | `guide.ts`, `visits.ts` |
| 6 | The comment is right, and the four exports are gone. A search by name for other exports, and for styles, that nothing uses at all found none. About 110 exports are used in their own file alone, mostly types, and stay as they are. `isWide` in `store.ts` is used by its tests alone. I left it, as `last-touches` works there | |
| 7 | Below | `outbox.go` |
| 8 | Below | `guard.mjs` |
| 9 | A job `packages`, with `npm audit --audit-level=high` for both folders. It runs with every Check, as the one for Go does, and by schedule. Both have no known faults today. Tried on a package with a known critical fault, the command fails | `check.yml` |
| 10 | Corrected | `secrets.test.ts` |

## 3, the towns broken on purpose

| What was broken | What `towns:table` said |
|---|---|
| `Towns` throws | Fails at once, with the error from the console |
| The worker throws | Gives up waiting for the towns |
| The towns are drawn, but not to be seen | 0% green, where the real ones had 11 to 49% |
| The sheet does not fold (point 1) | 0% green on the phone |

Its part on an upright phone also has the first download fail, tries again, folds and unfolds the sheet by touch, and cuts the connection.

## 7, what a table that stops reading costs

Every connection keeps the state that is on its way and the newest one after it. Anything else that waits is kept in its order, and 32 of those still cut a connection off. Measured with 600 connections in 100 rooms that all stop
at once, sent states of 82 KB with 4 KB of their own, and `GOMEMLIMIT` as on the server:

| Live memory, compressed as browsers have it | After 10 states | 20 | 30 | 60 |
|---|---|---|---|---|
| Before | 193 MB | 302 | 412 | |
| Now | 115 MB | 115 | 115 | 115 |

The 15 MB of the idle connections are in it, and so is the other end of them, which the server does not have. The whole process held 200 MB, which is its limit, of the 240 allowed. The rooms themselves were not in this, nor what the
system keeps for the sockets. The test that measured it is not kept. The comment in the unit file and `docs/HOSTING.md` are corrected.

The test of a slow client now has one second to write instead of ten. States no longer fill its queue, so it is the time to write that ends it.

## 8, maps in earlier commits

`npm run world:guard -- --since origin/main` looks at every version of every file in the commits that are not on `main`, and at what a merge itself brought in. On `main` it looks at the commits that have just come. It takes 6
seconds for 625 commits, and says only the file and the commit. It found, in commits that were there already:

| Commit | File |
|---|---|
| `c7f1a338`, `409375bd`, `1a5f4583`, `ee50f068`, `6caa760c`, `14028d31` | `frontend/tools/world/bake/bake.test.mjs` |
| `8ecf1a50` | `frontend/tools/world/bake/homes.test.mjs` |

I looked at all seven. They are made-up samples of our own tests, so exactly these versions are let by, by their hash. Please look as well before the branch goes to `main`. A single position, or a very short line, is still
missed, as it is by the guard of the files as they are.

## Looked at

In Chromium drawn in software, with the real server, by touch.

| What | How it looked |
|---|---|
| 390 x 844, own turn before the roll: ordinary, with much to settle, the last turn. There, "Show the move", there again, back, and called home by the next turn | Good. The whole town is in the picture |
| The same with the keyboard alone and less motion | Good, and the focus stays on the button |
| 390 x 844, taken to see a small and a tall building that was bought | Good, the building is above the sheet |
| 360 x 640 | Good. "Your town" lay over the race during a long read, which is mended |
| 768 x 1024 | Good |
| 844 x 390, the same three turns | Good. The town is small beside a long read, but whole |
| Somebody else's dream card, at a town at 1366 x 768 and in the wide view at 390 x 844 | The view stays, and the dream comes after |
| The connection lost, at all three sizes, and the towns not to be fetched at 390 x 844 | Good |

Long names were used for the player and, in some of these, the bot.

## For joining `claude/last-touches` and `claude/whole-mend`

- **`showDream` is in `last-touches` too**, with the same name and use, and will conflict in `store.ts`. Keep the one here: it does not need `looking`, because the director ranks the two. Theirs still takes a player out of a town or the
  wide view.
- **`whole-mend`** conflicts in `TownsOnBoard.tsx` alone. Here `useFetched` takes the place of `lazy`, which would remember a failure for good. Keep that, with their `playing`. `Towns` then has a property, which the type of `useFetched`
  has to let through.
- `knighthood` joins without a conflict. All this was tried at 21:45 on 31 December, without building or testing the result, and nothing of it was kept.

## Left

- **The board may be empty for a moment as its canvas changes size.** I saw it here, and in the build without this work too. `whole-mend` has the cure.
- When a part cannot be fetched the page reloads by itself, at most twice for one release, as before. So "Try again" is seen only after that, or while the server cannot be reached.
- Trying again was seen in Chromium alone. Firefox and Safari were not to be had here.
- The board has 0.4 KB left of what it may weigh, 461.3 KB of 461.7, and the towns 87.1 of 90.

## Checks

**Every job of Check passes** on `eb38feb4`, the last commit before this report ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53040463408)). `towns:table` took 49 seconds of it. The rehearsal of the server, which
begins by itself when a unit file changes, passes as well.

Here `go vet`, `go test ./...`, `npm run typecheck`, `npm test` (2,993 passed), `npm run build` and the budget pass. In a first run of `npm test`, with browsers and the Go tests at work beside it, one test of the causeways took 6 seconds
where 5 are allowed. It passed by itself, and in the whole run after that. The race detector was left to Check for the server's tests, as they take minutes with it, with and without this work.

The new tests of points 1, 2, 3, 4, 5, 7 and 8 were each run without their cure, and failed. Points 6 and 10 are comments and code that nothing used, so they have none.
