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
Invite links look like `/play/K7QMR`; older ones, `/?room=K7QMR`, still work.

## New releases

Two releases can be open at once, and the first letter of a room's code says which one the room is on. `/play/CODE` gets that release's page
and `/ws?room=CODE` its server; `/` and a plain `/ws` get the newest. A page must only ever talk to its own server, so before going to any seat
`src/net/connection.ts` asks for the page at the room's address. If it is another than the one running, the page reloads there, and where the
player was going crosses the reload in `sessionStorage` (`src/net/carried.ts`). When a finished table plays again after a newer release has
opened, the old server answers `moved` with a seat on the new one, and the page goes there the same way.

After a dropped connection comes back and the server has answered the rejoin, `src/newRelease.ts` asks for the page at this address again and
reloads if it has been replaced. The seat is kept. If the game has gone, the reason crosses the reload too and is shown once.
