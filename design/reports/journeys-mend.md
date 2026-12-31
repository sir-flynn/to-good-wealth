# The journeys during play, mended and joined

Branch `claude/journeys-mend`, from `claude/journeys-in-play`, joined with `life/world-towns` as it was at `e1dfdfb`. Page only: the server is unchanged.

## What is done

1. **Change of level.** Only a graphics card that has really gone counts as lost. The globe and its places are met again after a change, or on another canvas. The list no longer goes empty for a moment when a finer globe takes the place of another, which took the button from under the keyboard, and no globe is changed while somebody is setting off through it, which ended their journey.
2. **A journey cut short** counts from when it sets off, but its place is seen only on arrival, or in a still. Until then it is offered again.
3. **Rematch.** Each game begins a new journal, which is watched for from the lobby on.
4. **A lost connection** brings people home the quick way and keeps them there until it is back. The table's own notices now show while somebody is away.
5. **Losing the camera.** Any visit, or a hand on the picture, counts as busy, and the page goes on trying for as long as the moment lasts. A newer moment at a place that cannot be visited no longer pushes out one that can.
6. **Keyboard and screen reader.** The keyboard goes back to where it was, to the same button made anew, or to the move. Focus or a press inside the panel holds the stay. A still is announced, and Escape closes it.
7. **Fetching** begins after the first quiet second, and only while the page is in view. A place and its maps are let go at once when the page is hidden. Once ready, and after two minutes without a quiet moment, it is only offered, and it is let go two minutes later.
8. **Refusing maps** frees the place and its maps at once. The map of the whole world stays, because the globe on the board is painted from it.
9. **A still** closes when its game ends, carries on or is left.
10. **Browser tests:** see below.
11. **Privacy page:** says that the tab keeps the places flown to or shown in a picture, with the game's code and the rounds. Its test holds it to that.
12. **The stored journal** counts as empty unless it has the right shape.
13. **Words:** places without the line "have only their own words". A dream's offer says "See your dream".
14. **The line about not being connected** shows on the way in and out as well.
15. **Stills:** the guard lets by only the approved ones, by SHA-256. A new one needs a line in `tools/world/guard.mjs`.
16. **Joined** as the task says. `SeeWhere` calls `setOff`. Over a dream only one button shows: "See where it is", or "See your dream once more" beside the results. `life/world-towns` moved on during the work, so its later commits were joined too, with their tests. From them come a `Panels` that is told everything, and `needed` in the store, so that no button for a journey does nothing.

Each of the first five has a test. Each was seen to fail with its cure taken out.

## Where the task and the code differ

- Point 1 happened only where the change of level also changed the maps, as into or out of Low.
- Point 5: nothing on this branch asks for the wide view or a visit to a town yet. The tests ask the director for them as the board and town branches do.
- Point 13: `WorldPanels.tsx` had no such words. They were in the README and `words.ts`.

## Browser tests

`npm run world:journeys` has nine parts, half as many at once as there are processors. New ones: a change of level (from Medium to Low, where the maps change too) with two journeys and a lost card, a hidden tab, a lost connection, and maps that fail. "The game stood still" now fails unless their turn comes round while they are away.

Coming home, on the page's own clock and held between 0.9 and 1.7 seconds: **1.53 seconds** from the place, **1.25 seconds** from early on the way there, and 1 second before the camera has left the board. That clock ticks once for each refresh of the screen, so a slow machine measures the same.

## What was looked at

Drawn in software at 1366x768, 390x844 and 844x390, on the invented land, with a long player's name and the credits of eight real sources lent to it.

| Looked at | How it looked |
| --- | --- |
| The way out, the place, the way home | The line and the credits fit. On a sideways phone they cover the lower half, as before |
| List of places, own names and buttons | Fits, scrolled on phones |
| "See your dream", "See where it is", "once more" | One at a time, clear of the move and the results. "See where it is" would have lain over the sheet of an upright phone, so it now stands where offers do. Also looked at in a window of 1024x700 |
| "Could not be reached" | It covered the move or the money on both phones. Mended |
| Lost connection | Seen away on the laptop, and at the table on both phones, as they were home by then |
| Still | As before |

Reduced motion was tried in the part with stills, and the keyboard in most parts.

## Checks

`npm run typecheck`, `npm test` (2,323 passed, 3 skipped), `npm run build`, the budget and the guard pass, and so do `world:journeys` and `world:trial`. `go vet ./...` passes.

**Check does not pass whole** (run 53026910410, on 52f0312). Its backend, frontend, game, infra and vulnerabilities jobs do. **Simulations** fails: `TestANormalRace`, on the balance of the race, with the same 94.2% for whoever reaches the flag as on `life/world-towns` alone. This branch changes no rule, and the race was not touched. On this machine the same tests ran into Go's limit of ten minutes beside the browsers, so `go test ./...` has not passed here.

Check's slower machine found faults that this one had not: the changed globe above, and a place given up while it was still being made.

## What is left

- `life/world-towns` has three commits more, up to `31755ba`, which are not joined here. They conflict in `check.yml`, the README, `World.tsx`, `WorldPanels.tsx` with its test, and `away.ts`. The largest thing in them for the page tells somebody who has waited a minute for a place that they can go back.
- Nothing was tried on a graphics card, a real phone, with real maps or with a real screen reader.
- A journey under way when the page is hidden waits until it is looked at again.
- When the towns and the board are joined, their visits need nothing new: `director.busy` covers them.
