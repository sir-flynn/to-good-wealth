# towns-mend: what the reviews of the towns' server left to do

Branch `claude/towns-mend`, from `origin/claude/towns-server`. Server only, with its report.

1. `TestNothingSentGivesASecretAway` plays going out, moving in, ending a stay and buying a stake, but not the other three ways to `went-out`: a weekend that was kept (`gifts.go`), a day out with friends (`dream_life.go`) and a trip with a hotel guest (`residency.go`). Play those too, with the same dice at both tables. Prove that it bites: put a private amount into each in turn, see it fail, and take it out again. Say in the comment and the report that it covers every top-level field of `Mine`, and no more than that.
2. News that somebody took your quarter or finished a landmark is read from the list of happenings at the start of a turn, and with six players about 2% has dropped off the list by then. Raise `maxHappenings` to about 30, with the comments and tests that name the number, here and in `protocol.ts`. Measure again how much is lost with four and six players, and how large the biggest state becomes.
3. `design/reports/towns-server.md` tells the page to use `characterOf(seed, street)`. The page already has `characterOn(street, seed)` in `frontend/src/scene/town/seed.ts` on `claude/towns-on-board`, and the two disagree. `characterOn` is the one to keep: correct the report, and remove the other if it is in the code.
4. Say in the report that somebody who leaves the game while living in a hotel, and a rematch, send no `moved-out`, so who lives where must be drawn from `player.residency`.
5. `backend/internal/game/towns_test.go` is also a new, different file on `claude/towns-on-board`. Rename this one so that they can be joined.
