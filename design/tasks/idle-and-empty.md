# idle-and-empty: somebody who sits still, and a landing with nothing in it

Branch `claude/idle-and-empty`, from `origin/life/empire`. Mostly the server.

1. **Somebody connected who does not move** takes the full time on every step for as long as they like. After two turns in a row in which their clock ran out, play for them at the pace of somebody away, tell the table that this is happening, and give them their full time back at their first press. It must not touch the patience kept for a lost connection, going to bed, a pause, or a vote. Room tests for each. See `room/turns.go`, `session.go`, `presence.go`, `timings.go`, and `ui/logic/away.ts`, `ui/turn/Waiting.tsx`.
2. **Landing again on your own reserved dream** while still short of it shows a card with nothing to do. Let that landing bring a letter or one of the player's affairs, as any other dream space does, and keep the present card only if neither comes. See `landDream()` in `game/outer.go`. This may move the balance slightly: play the simulations and say what changed.
3. **Keeping or selling fame**: `craze_balance_test.go` checks that neither is always right only for fame that lasts for good. Make the same comparison at the half hour and the hour rung. Change the sums only if one of them wins by more than the test already allows.
