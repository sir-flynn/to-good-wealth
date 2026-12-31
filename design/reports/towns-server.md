# The server's part of the towns

Finished on `claude/towns-server`, from `life/empire` at `218cfa2`. Nothing in the rules, the balance, the bots or the screens has changed.

## What is sent

| What | Where | When |
|---|---|---|
| `townSeed` | the state | A whole number from 1 to 4,294,967,295. New at each start, the same until the rematch, missing in the lobby |
| `went-out` | a happening | An outing or a visit, a weekend that was kept, a day out with friends from a dream, and a trip with another hotel guest |
| `moved-in`, `moved-out` | happenings | A stay in a hotel begins or ends, for whatever reason |
| `placeId` | those three, and `stake-bought` | The id of the place, as in `Place.id` |

The three new happenings carry `seq`, `kind`, `playerId`, `placeId` and `shot`, and nothing else. Their `shot` is always 3, so they never move
a camera and never use up another event's turn with it. `stake-bought` keeps the shot of 1 that it had.

`.bin` files are served as `application/octet-stream`. No other branch had done that on this server. The maps go to `/assets/world/`, so they are
kept for a year like everything else in `/assets/`. The security policy is as it was, and `static_test.go` now holds its exact text.

### What a town needs, field by field

Everything `publicTown.ts` reads was already there, under the same names:

| `publicTown.ts` | The state |
|---|---|
| `goodLife`, `children` | `ring`, `children` of the player |
| `plot`, `kind`, `name`, `class`, `stage`, `level` | the same in each holding. A 0 is left out, except for `plot` |
| `runDown` | `runDown` or `snag` |
| `works` | `works`, with `cheap` and `stopped` |
| `garden` | `garden` |
| `stakes` | `placeId` of each holding of the kind `hotel` |

`holdings` is in the order things were bought. What is sold or closed drops out, and nothing else moves. A test plays whole games and looks
after every move.

### What changes a building

| On screen | Told by |
|---|---|
| Bought | `deal-bought`; the two things people start with are only in the state |
| Improved | `works-started`, `works-overran`, `works-stopped`, `works-done`, `grown`, `floated` |
| Damaged | `deal-snag`, `run-down` |
| Repaired | `mended`, or `works-done` and `grown`, which put everything right too |
| Sold or gone | `sold`, `closed`, `fresh-start` |

So nothing was added there. One repair has no happening: the roofers that come with a dream. `runDown` and `snag` go from the state, so the
difference between two towns shows it.

## Why nothing leaks

- The seed comes from `crypto/rand` in the room (`room/secrets.go`), after the game has started. It is not made from the room code, the dice or anything in
  the game, so it says nothing about them. The engine only keeps it. A test plays the same game with a seed and without, and every state is
  the same but for that one field.
- Before and after this work, 60 games between bots (2 to 6 players, 12 seeds each) gave the same state after every move, happenings aside.
- A town and its rank are worked out by the page from the fields above, all of which everybody was sent already. No rank or weight is sent.
- `TestNothingSentGivesASecretAway` has two tables do the same things with the same dice, among them every way to `went-out`. At one, somebody has
  something in every top-level field of `Mine`; at the other, nobody has. What is sent is the same to the letter. It fails if a top-level field is
  added to `Mine` and not to the test. It covers those fields and no more: not every field inside them, nor what a player has that `Mine` leaves out.
- `moved-out` is the same however a stay ended. `pastStay.ended` in the state has always said why, to everybody. The page should not repeat
  it beside the happening.

## How the page swaps its stand-in seed for the real one

Wherever the page now makes up a seed for `describeTown`, it passes `state.townSeed`. It is a number already, and exact. While it is missing (the
lobby, or an older server) there are no towns to draw.

The kind of town is not sent, because the seed and `street` settle it. `street` is 0 to 5, dealt at the start and kept when others leave. The
page has this already, as `characterOn(street, seed)` in `frontend/src/scene/town/seed.ts` on `claude/towns-on-board`, and that is the one to use
everywhere. It gives six people six different kinds. An earlier version of this report had another way to choose, which gives other kinds: do not
use it. Do not use a player's place in `players` either, which changes when somebody leaves.

```ts
const { townSeed } = state
if (townSeed && player.street !== undefined) {
  const town = describeTown(townSeed, characterOn(player.street, townSeed), publicTown(player))
}
```

- A new `townSeed` means new towns: throw the old ones away and build nothing on screen for it.
- Draw from the state, and use happenings only for timing. The state keeps the last 30, and a page that has just arrived is shown none of them.
- Draw who lives where from `player.residency`, whose `place` is where they live now, and never from adding up `moved-in` and `moved-out`.
  Somebody who leaves the game while living in a hotel sends no `moved-out`: they are only gone from `players`. Nor does a rematch, which
  empties the list of happenings and everybody's `residency`.

## Edges that are tested

Leaving, losing the connection and coming back, a table with a bot, starting without somebody, going under, playing on after the end, going back to the
result, and a rematch in the same room.

## Checks

At `b7e131c`, the last commit with code in it, these pass: `go vet ./...`, `go test ./...`, `go test -race ./...`, `npm run typecheck` and `npm test`.
Check passes too, in all its jobs: run 52998801912.
`moments.json` is as it was, since its test did not ask for a new one. No test was weakened. One was given more to look for: the place on `stake-bought`.

What was mended since, on `claude/towns-mend`, is in [towns-mend.md](towns-mend.md).

## What is left

- The page: the real seed, and what to show for the three new happenings.
- A night in a hotel that somebody at the table has a stake in is `stayed`, as before, and not `went-out` as well. Its `space` leads to the place.
- `docs/RULES.md` and the backend README said nothing that is now untrue, so they are as they were.
