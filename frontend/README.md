# Frontend

React and three.js client for To Good Wealth. Rules are in [docs/RULES.md](../docs/RULES.md) and the look is in
[docs/DESIGN.md](../docs/DESIGN.md).

```sh
npm install
npm run dev        # http://localhost:5173, passing /ws to the Go server on port 8080 (start that with DEV=1)
npm run typecheck
npm test
npm run smoke      # plays a shortened game in Chromium against the Go server; needs Go, and "npx playwright install chromium-headless-shell" once
npm run textures   # repaints src/scene/textures after a change to tools/textures
npm run build      # into dist/, which the Go server serves when STATIC_DIR points at it
```

| Folder | What it holds |
| --- | --- |
| `src/net` | The socket, seats and reconnecting, and the store everything reads. `protocol.ts` mirrors the server's `types.go`. |
| `src/lobby` | The welcome panel and the lobby. |
| `src/reel` | The introduction at `/about`, played on the real board with the real cards. See below. |
| `src/privacy` | The page at `/privacy`. Change its words whenever what the game keeps, in the browser or on the server, changes. |
| `src/ui` | Design tokens, the logo and everything drawn over the board in a game. |
| `src/scene`, `src/environment`, `src/models`, `src/pieces` | The board, sky and weather, buildings and playing pieces. |
| `src/audio`, `src/settings` | Sound, and what a player can adjust. |
| `tools` | The smoke test, and the painters behind the board's textures and the lobby's dream pictures. |

## Dreams

Each of the 31 dreams is one sculpture on its own plinth: `equestrian-estate` is `buildEquestrianEstate` in
`src/models/dreams/equestrianEstate.ts`. It is fetched only when it is about to be shown, and `models.test.ts` holds it to its
plot and its triangle limits. After changing one, draw its picture for the lobby again:

```sh
npx playwright install chromium    # once
node tools/dreamPictures/shoot.mjs equestrian-estate    # or no id, for all of them
```

Aqua has two more sculptures. `aquaAtSea.ts` is the yacht at anchor beyond the board, which is what every view of that dream shows, and
`aquaBerth.ts` is what stands on its plot. `aqua.ts` is only for the lobby picture.

An open fire is drawn live beside its sculpture (`src/models/fire`). Name its line in `fireLines.ts` and give the sculpture a trough for it.

Dreams are sculpted in a worker, so the page never drops a frame for one (`src/models/dreams/load`). The last few are kept, a failed
download is tried again until it works, with a bare plinth standing in, and a plot waits a second for a change of mind to settle. Nothing
a dream uses may touch the page: no `document`, no `window`.

Shared parts are in `src/models/kit`, in folders named after what they make. Several hold variants, because changing which one a
finished dream uses would change the dream. A new model starts with these: `people/person` for people (`silhouette` far off, `jointed` for a pose in
metres, `crew` aboard a boat), `plants/sprays` for trees and bushes, `placing/placed` with `stand` to set a part down, and `turned/creased` for
anything round. The basic tools under them (boxes, limbs, noise, the palette) are in `src/models/sculpt`.

## Seats and tabs

A seat's token lives in `sessionStorage`, so a reload returns to the game and a second tab is a second player. It is also kept
in `localStorage` for a tab that was closed and reopened; tabs ask each other which seats are in use before taking one.
Invite links look like `/?room=K7QMR`.

## The reel

`/about` shows a newcomer how the game goes, one line at a time. `src/reel/script.ts` is all of it: what is on the board, where the camera
stands, what is said, for how long, and what each press leads to. `projector.ts` runs it, `board.ts` lends it the store that everything on
the board follows, and gives it back, and `shots.ts` places the camera. Nothing it does reaches the server.

What it shows is what the rules do. `backend/internal/game/reel_test.go` plays each moment through the engine and holds `moments.json` to the
result. After changing a rule, a card or the state's shape, write it again, then read the reel's words against it:

```sh
cd backend && go test ./internal/game -run Reel -update
```

## New releases

After a dropped connection comes back and the server has answered the rejoin, `src/newRelease.ts` checks whether the server has a newer page and
reloads if so. The seat is kept. If the game has gone, the reason crosses the reload in `sessionStorage` and is shown once.
