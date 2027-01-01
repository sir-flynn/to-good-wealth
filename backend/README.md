# Backend

The multiplayer server for To Good Wealth, in Go. One process holds every game in memory, so a restart ends the games in progress.

| Package | Job |
| --- | --- |
| `internal/game` | The rules. No clocks, sockets or locks. See `docs/RULES.md`. |
| `internal/room` | Seats, session tokens, turn clocks, bots, and telling everyone the new state. |
| `internal/server` | HTTP, WebSockets, limits, security headers and the built frontend. |
| `cmd/server` | Reads the environment and starts it all. |

## Run

```sh
DEV=1 go run ./cmd/server     # with "npm run dev" in frontend/
go test ./internal/game    # the simulations too, which -race skips. GitHub plays them in four parts: a slow new one may need a place in one of them, in .github/workflows/check.yml
go test -race ./...
go test -tags balance ./internal/game -run HowOftenCardsRepeat -v    # seconds: how much of a game, and of its rematch, a table has seen before; after adding or taking away cards
go test -tags balance ./internal/game -run 'Fame|LastChoice|Gift|FirstToADream|ReadingAndPreparing|TaxAndCars|SendingAReturn|VAT|HonestPlanning|EvasionLoses|LivingAbroad' -timeout 90m    # several minutes of bot games, after changing the sums of fame, problems, letters or tax
go test -tags balance ./internal/game -run TheJudgeKnows -v    # seconds: whether the score for choosing tells care from luck, after changing judge*.go
STATIC_DIR=../frontend/dist go run ./cmd/server
```

Anything longer than a minute or two is better played on GitHub: put a name, a test, its tags and its settings for each part in `.github/simulations.json`, and push a branch called `simulate/<anything>`. Each part has a job of its own, up to 20 at once, and
`gh run view` or the summary of the run has the figures. `node .github/scripts/simulate.mjs plan` checks the list first.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on |
| `LISTEN_HOST` | none | The one address to listen on. `127.0.0.1` keeps the server to this machine, so that Windows does not ask about its firewall. None listens on every address, as the live game must |
| `STATIC_DIR` | none | Built frontend to serve |
| `ALLOWED_ORIGINS` | none | Extra exact origins, separated by commas. The server's own origin is always allowed |
| `TRUST_PROXY` | `0` | Set to `1` behind one proxy that sets `X-Forwarded-For` (a load balancer), `2` behind two (CloudFront and a load balancer) |
| `MAX_ROOMS` | `500` | Games at once |
| `ORIGIN_KEY` | none | Secret that the proxy in front must send as `X-Origin-Key`; see below. At least 32 characters, or the server will not start |
| `DEV` | none | `1` allows `http://localhost:5173` |

`GET /healthz` answers `ok`. `GET /ws` speaks the protocol in `frontend/src/net/protocol.ts`. The state is encoded once for the whole table, as `Public`, so nothing private may go in it: of a player it holds only what `Seen` lists. What only one player may see goes in their `Private`, with all of themselves, and is added to their own copy (`public.go`).

## Behaviour worth knowing

- The server waits for the dice and the walk before it starts a bot's reading time (`room/pace.go`). Both sides take the length
  of that animation from `internal/game/content/timing.json`.
- A connected human has 3 minutes, or 10 when everybody else is a bot. Somebody who drops has 2 minutes 30 seconds to come back, added up over the game however often it
  happens, and 20 s each time once that has gone. After that they are played for at the pace of a bot until they return, and then
  `missed` tells them what was done for them. The clock belongs to the roll, choice or card, so buying or borrowing does not restart it.
  A connected human whose clock runs out in two turns in a row, with no press in between, is played for at the same pace until their next press, but only while another connected human is still moving (`room/still.go`).
  `deadline` covers humans only. A result that comes late (a haggle, a check, a reveal, or an answer in public or while famous) extends it, once
  each, so that there are at least 30 s to read it.
- What came of a bot's answer, in public or while famous, stays up for 4 s, or 2.5 s with three or more bots. Its other moves follow on sooner.
- Anybody may ask for a pause (`room/pause.go`). It begins once every connected person has agreed, and until then the game goes on. Bots and
  anybody disconnected have no say. It stops every clock and every automatic move, and what was being waited for has as long left afterwards as it had
  before. Anybody may end it, and it ends by itself after 30 minutes. An empty room is kept until then, and only then starts its 10 minutes, unless its creator's address is at its limit and wants another game: then it may go after 5. Nobody
  answering within a minute counts as no, and somebody turned down has to wait two minutes to ask again.
- A room with nobody connected stops and keeps its seats, then closes after 10 minutes, or after an hour in which no human does
  anything. When every room is taken, the lobby or finished game abandoned longest (at least a minute) makes way for a new one.
  While somebody is connected, a player missing from the lobby for a minute loses their seat.
- The host cannot start while somebody connected has yet to say they are ready, except by starting without them, which takes them out.
- The host can take anybody out of the lobby. A name already at the table gets a number.
- If the host is away when a game ends, any player still connected may call the rematch.
- When a game ends the server has already settled everything. Each page then shows how it ended and says `watched` when it is done. A rematch, a move to a newer
  release and playing on all wait for that, for 90 s at most, and never for anybody who has lost their connection (`room/ending.go`). Somebody who asks to play on
  gives the others a minute to answer. Those who do not are played for at the pace of a bot until they join in.
- While the standings are sealed the state holds nobody's points. Each player's own go in their `Mine`.
- Close codes: `4001` the same player connected elsewhere, `4002` the room closed, `4003` removed by the host, `4004` left as
  asked (do not reconnect after any of these), `1012` the server is restarting, `1008` too many messages or no seat taken
  within 30 s.
- Limits are per IPv4 address or IPv6 /64, with a wider budget for each IPv6 /48.
- Rooms open at once are limited too: 5 per IPv4 address or IPv6 /64, and 20 per /48. A room counts towards the address that
  created it until it closes, even if that player has left. At the limit, the one of theirs that has been empty longest (at
  least a minute) makes way, even with a game under way.
- With `ORIGIN_KEY` set, every request without the key gets 403, so nobody can go round our own CloudFront distribution and forge
  addresses. The one exception is `GET /healthz` from the machine itself, judged by the TCP connection and not by a header. To
  change the key, set the old and new ones separated by a comma until the proxy sends the new one.
- A table is sent at most 15 updates at once and then two a second, always ending with the latest state. Everyone at one address
  shares 20 messages a second, on top of one a second kept for each seated player.
- At startup and then every minute, even when nobody is here, the log gives the number of rooms, connections and refusals by kind.
  A release reads the latest line to tell whether anybody is playing. The log never names players, rooms or addresses.
- Run a single instance, or route by room, because rooms are not shared between processes.
- Files are served uncompressed; let CloudFront compress them.
