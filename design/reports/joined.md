# joined: the finished pieces in one branch

Branch `claude/joined`, from `origin/life/whole`.

## For the owner to know first

**One job of Check is red, `simulations (every other race)`, and I left it so.** In a normal game of two without the running start, whoever reaches the flag may win 65 to 80% of the time, and it is 80.6%.

- It is not from the joining. 20,000 games give 80.7% on `life/fairness` alone, and 80.8 and 80.7% here, on two sets of seeds. The comment in `race_test.go` says 80.6 as well. The 1,200 games of the test came out just below 80 there by luck, and here they do not.
- More games would not help, and I raised no limit. **To be decided:** change a rule so that the figure falls, or let this race miss its target by a little, as the short ones may already (`callersWinMore`).

## What is joined

In this order, each with a merge commit: `whole-mend`, `review-mend`, `last-touches`, `knighthood-letter`, `life/fairness` (its last Check was green) and `sound-start`, whose report came while I worked. `life/game` was in already. `life/whole` was merged again twice, last at `4838e218`.

## Settled by judgement

| Where | What was chosen |
|---|---|
| `store.ts` | The `showDream` of `review-mend`, beside `lookAt` and `lookBack` of `last-touches`. The tests of both stand |
| `TownsOnBoard.tsx` | `useFetched` with `playing`. The type of `useFetched` lets a property through |
| `World.tsx`, `useOuting.ts` | The journeys as `life/whole` has them now, with the late size of the canvas and `giveWay` of `whole-mend` |
| `CameraRig.tsx` | A changed size is taken in before a piece is followed |
| Flights from the lobby | `last-touches` set off at once. Now the place is made ready first, as in a game, and the words speak of the lobby |
| `guard.mjs` | The newer rules of `life/whole` hold for files in earlier commits too |
| `PortraitLayout.tsx` | The sheet folds for a town and for a ceremony, and one press brings the move back whichever it was |
| `dreams.json`, the help | The prices and points of `life/fairness`, with the pins and the other words of `life/whole` |

`moments.json` was written again by its tool.

## What only the joining broke, and is mended

- **An honour while the camera is beside a piece** was left out, as following a piece now counts as a visit. It is shown. Until it is over no other piece is followed and no journey begins by itself.
- **"Stay here" in the lobby** lay under the bar of the close look on a phone on its side. What is said of a flight stands at the top there.
- **The keyboard was on nothing after a flight from the lobby.** It is on "See the real place" again, seen at 844x390.
- **A bot could ask for a seventh trade in a turn**, which is refused. A test with random moves met it.
- **The best job against the worst with six players** came to 1.62, where 1.6 is the limit. 20,000 games give 1.41. As the comment there asks, more games are played, 7,200 for 3,600, and the limit is as it was.
- **The browsers' shortened game** was three times as long with six players under the fairer rules, too long for `smoke:phones`. Its flag now walks after about as many turns at any table. That tool also reads the news of a bot's dream before the vote.
- **`npm run games`** takes longer for the same reason and has a job of its own.

## Looked at

In Chromium drawn in software, on Low, with a name of 20 letters. The page was told that it had a graphics card, the land was the invented one, and honours and dream cards were put into real games by a script that is not in the repository.

| What | Where | How it looked |
|---|---|---|
| An honour as a piece has just been followed | 1366x768 | Good after mending |
| The same with less motion | 390x844 | Good, the sheet folds and comes back |
| At a town while somebody else's dream card comes up, then an honour, then back | 390x844, and with less motion 844x390 and 1366x768 | Good. The town stays, and the dream comes after |
| The story of a card, closed and open | 844x390 | Good |
| A journey that begins by itself after a landing and an honour | 1366x768 | Good. It waits for both, and comes home to the game |
| From the lobby to a dream's place | 844x390 there and back; the setting off at all three | Good after mending |
| Five games in a row | One size, by `npm run games` | 292 to 294 listeners after each |

## Figures

The board weighs 408.4 KB of 461.7, the world 87.8 of 120, the towns 87.6 of 90 and the finish 49.1 of 52. No limit was raised.

## Checks

On `2fbf112f`, the last commit with code, **every job of Check passes but the one above** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53060394926)), with the games in Chromium, Firefox and WebKit, the journeys and the towns.

Here `go vet`, `npm run typecheck`, `npm test` (3,203 passed), the build, the budget and the guard pass, and `go test ./...` fails in that one race alone. No test was weakened or skipped.

## Left

- The race above.
- On a phone on its side, beside a long read, a long name with a title is cut short in the strip of whose turn it is.
- While a place is made ready the keyboard is on nothing, as the button that was pressed has gone. Tab goes on from there.
- Nothing was seen on a real graphics card or on a level above Low, and nobody has listened to the sounds.
- What the reports of the pieces leave open still stands.
