# What the reviews of the towns' server left to do

Finished on `claude/towns-mend`, from `claude/towns-server` at `1925943`. Nothing in the rules, the balance, the bots or the screens has changed.

## What is done

1. `TestNothingSentGivesASecretAway` now plays all four ways to `went-out`: going out, a weekend that was kept, a day out with friends and a trip
   with another hotel guest. Both tables have the same dice, and the test counts the four, so that none can drop out unseen.
   To prove that it bites, what it costs somebody to live and then their last money were put in turn into the happening of each of the three new
   ways. It failed all six times, because the two tables were not sent the same. All of it was taken out again.
   **It covers every top-level field of `Mine`, and no more than that**: not every field inside them, nor what a player has that `Mine` leaves out.
2. `maxHappenings` is 30 instead of 20, and the comment in `protocol.ts` says so. The tests use the constant, so none named the number.
3. [towns-server.md](towns-server.md) tells the page to use `characterOn(street, seed)`. The other way to choose was only in that report and never in the code.
4. The report says that somebody who leaves while living in a hotel, and a rematch, send no `moved-out`, so who lives where is drawn from
   `player.residency`. `TestNobodyIsToldThatALeaverMovedOut` holds it to that.
5. `towns_test.go` is now `towns_told_test.go`. It shares no names of tests or helpers with the file on `claude/towns-on-board`.

## How much news is lost

300 whole games between bots at each size of table, looked at when each turn began. Counted is what the page would tell the player whose turn it is:
the last word on a quarter taken from them since their last turn, and each landmark that somebody else finished. It is lost if it had dropped off
the list. Sizes are of the biggest state in any of those games, as JSON, without anybody's `Mine`.

| Players | List | News | Quarters lost | Landmarks lost | Lost | Biggest state, bytes |
|---|---|---|---|---|---|---|
| 4 | 20, as before | 3,774 | 4 | 2 | 0.16% | 63,193 |
| 4 | **30** | 3,774 | 0 | 0 | 0 | 64,336 |
| 6 | 20, as before | 6,360 | 69 | 43 | 1.76% | 80,434 |
| 6 | **30** | 6,360 | 6 | 0 | 0.09% | 81,586 |
| 6 | 40 | 6,360 | 0 | 0 | 0 | 82,842 |

So 30 adds about 1.2 kB, or 1.4%, to the biggest state with six players. The most happenings between two turns of one player was 46 with four players and
63 with six. The test that measured this is not kept.

## Checks

At `dd21366`, the last commit with code in it, these pass: `go vet ./...`, `go test ./...`, `npm run typecheck`, `npm test` and `npm run build`.
Check passes too, in all its jobs: run 53005500074. Its job for WebKit had to be run a second time, as the first ran out of time while it fetched
system packages and never reached a test. No test was weakened or skipped.

The file of tests on `claude/towns-on-board` was put beside this one for a moment, and `go vet` was content with both.

## What was looked at

Nothing on a screen has changed, so no screens were looked at by eye. Check plays its short games in three browsers.

## What is left

- With six players about 1 piece of such news in 1,000 is still lost. In these games a list of 40 lost none.
- The page's part is listed in [towns-server.md](towns-server.md).
