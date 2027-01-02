# Frontend

React and three.js client for To Good Wealth. Rules are in [docs/RULES.md](../docs/RULES.md) and the look is in
[docs/DESIGN.md](../docs/DESIGN.md).

```sh
npm install
npm run dev        # http://localhost:5173, passing /ws to the Go server on port 8080 (start that with DEV=1)
npm run typecheck
npm test
npm run smoke      # plays a shortened game in Chromium against the Go server; needs Go, and "npx playwright install chromium-headless-shell" once
npm run smoke:bots # plays one person against a bot to the podium, on a laptop and a phone held both ways; tools/botGame.mjs lists its settings
npm run smoke:phones # plays two people on phones and four bots from the first page to the rematch, by touch alone, and measures every button for a thumb
SMOKE_BROWSER=webkit npm run smoke    # any of them in WebKit, the engine of Safari, or in firefox; "npx playwright install firefox webkit" once
npm run stage      # draws a small scene in Chromium, on the screen and in the target the world is drawn into, and fails if they differ by a dot
npm run table      # draws every moment on the table at every size, without a server or a board, and measures it; -- --keys goes through each with the keyboard
npm run table -- --motion    # only what moves on the table, a picture at a time: see src/ui/table/moving. With TABLE_PICTURES it keeps the frames
npm run games      # plays five games in a row and fails if the page keeps a listener of each; -- --who says whose
npm run resize     # changes the size of the board and the number of its dots on every level, and fails if anybody could see it empty
npm run levels     # counts what is made when a game begins or the level changes, and fails if anybody has to wait for it; tools/levels.mjs says how to measure a real graphics card
npm run build -- --manifest && npm run budget    # fails when the code that comes with the board has grown too much; see tools/budget.mjs
npm run measure    # how quickly the board appears on this machine, and what it costs to draw; tools/measure.mjs says how to compare two builds
npm run textures   # repaints src/scene/textures after a change to tools/textures (tools/textures/finest is for Ultra)
npm run world -- --from <folder>    # unpacks the maps of real places into .world; see The world
npm run build      # into dist/, which the Go server serves when STATIC_DIR points at it
```

| Folder | What it holds |
| --- | --- |
| `src/net` | The socket, seats and reconnecting, and the store everything reads. `protocol.ts` mirrors the server's `types.go`. |
| `src/lobby` | The first page and the lobby. |
| `src/reel` | The introduction at `/about`, played on the real board with the real cards. See below. |
| `src/choosing` | The past games, with how well somebody chose in each, that their own browser keeps. |
| `src/privacy` | The page at `/privacy`. Change its words whenever what the game keeps, in the browser or on the server, changes. |
| `src/ui` | Design tokens, the logo and everything drawn over the board in a game. |
| `src/scene`, `src/environment`, `src/models`, `src/pieces` | The board, sky and weather, buildings and playing pieces. |
| `src/world` | What it takes to fly from the globe to a real place. Fetched by itself, and never before the board is drawn. |
| `world` | The list of map archives, with their sources and hashes, and an invented land for the tests. |
| `src/audio`, `src/settings` | Sound, and what a player can adjust. |
| `tools` | The smoke tests, the check of the target the world is drawn into, the limits on download size, the world's maps, the measuring of speed, and the painters behind the board's textures and the lobby's dream pictures. |

## The house

The house beside the board is in two parts. `src/models/house` makes the building with the board: outline, roofs, terrace, pool and planting. Everything in it and on its terraces is in
`src/models/house/rooms`, which is made in the worker of the dreams and comes a moment later, in three makings: `plain` on Low, `soft` on Medium, `fine` above.

- Furniture is made in metres round its own feet (`pieces/`) with the tools of a `Setting`, and put down in a room by `ground.ts`, `upstairs.ts` and `outdoors.ts`. What goes into `close()` is fetched only when somebody comes close.
- `bake.ts` works out the light at every point: what reaches it from the lamps of its room, from the fire and from the sky through the glass. Say where a lamp hangs with `lamp()`. Whatever is made with `box()` keeps light away; for anything else call `shade()`.
- The day is worked out there too: what the sky sends through the glass (`glazed`, `eaves`), what the floors throw back up, and the noon sun through the skylights in the roof. `daylight.ts` says how far the day is up; from dusk on it is 0 and the pictures of the evening do not change by a dot. `sunlit.ts` is the same for the building and its pool.
- `roomsMaterial.ts` is the material of every model with that light in it. `lampTimes.ts` says when each room is lit and when it goes dark, the same for every player.
- `useRooms.ts` has them made and frees them. Only those of the current level are kept. Above Low the frames of the glass come with them too, and the building has none of its own.
- `rooms.test.ts` holds the rooms to limits of their own.

Look at it from every side, and into each room, by day, at dusk and late at night. The views are named in `tools/house/views.ts`:

```sh
node tools/house/shoot.mjs living kitchen --levels low,high --hours day,early,dusk,late --size 1366x768    # into .house
node tools/house/weigh.mjs <built page> [another]    # what it costs in a real game
```

## Dreams

Each of the 31 dreams is one sculpture on its own plinth: `equestrian-estate` is `buildEquestrianEstate` in
`src/models/dreams/equestrianEstate.ts`. It is fetched only when it is about to be shown, and `models.test.ts` holds it to its
plot and its triangle limits. After changing one, draw its picture for the lobby again:

```sh
npx playwright install chromium    # once
node tools/dreamPictures/shoot.mjs equestrian-estate    # or no id, for all of them
```

Aqualot has three more sculptures. `aqualotAtSea.ts` is the yacht at anchor beyond the board, for whoever looks closely, `aqualotAfar.ts` is the same yacht as she is
seen from the board, with nothing so small that it would flicker, and `aqualotBerth.ts` is what stands on its plot. `aqualot.ts` is only for the lobby picture. Her lines are in
`src/world/places/built/aqualot/lines.ts`, which the yacht at the real place is built from too, so a curve that changes there changes both.

An open fire is drawn live beside its sculpture (`src/models/fire`). Name its line in `fireLines.ts` and give the sculpture a trough for it. Its
flames are held to be the brightest thing near them, so after a change to exposure or glow look at them again and redraw the lobby picture.

Dreams are sculpted in a worker, so the page never drops a frame for one (`src/models/dreams/load`). The last few are kept, a failed
download is tried again until it works, with a bare plinth standing in, and a plot waits a second for a change of mind to settle. What nobody
waits for any more is not made. What takes long, as the rooms of the house do, is made in pieces that let others in (`bench.ts`). Nothing
a dream uses may touch the page: no `document`, no `window`.

Shared parts are in `src/models/kit`, in folders named after what they make. Several hold variants, because changing which one a
finished dream uses would change the dream. A new model starts with these: `people/person` for people (`silhouette` far off, `jointed` for a pose in
metres, `crew` aboard a boat), `plants/sprays` for trees and bushes, `placing/placed` with `stand` to set a part down, and `turned/creased` for
anything round. The basic tools under them (boxes, limbs, noise, the palette) are in `src/models/sculpt`.

On its plot a dream stands on an island. `shore/withShore.ts` lays it in the worker, round the finished sculpture, and paves the way in; the lobby pictures are
drawn without it. **A new dream needs a line in `entries.ts`**, unless it is entered at the middle of its front, and may have one in `shore/kinds.ts`, which says
what its shore is made of. `shore.test.ts` walks up the paving of every dream, and `framing.test.ts` looks at each on every plot.

## Where everything stands

`src/scene/layout.ts` holds it all: the board, the six plots with the curves that lead to them, the house, and `TOWN_PLACES`, where the players' towns will be.
`src/scene/board/buildCauseways.ts` builds the causeways along those curves, in the worker that sculpts the dreams; ask `causewaysFor(level)` for them. A dream is entered at a side of its own, so ask `standingOn(plot, dream)` where it stands.

## What is fetched by itself

- **`partOf(..., { needed: true })`** is for a part without which nobody can play: the lobby, the table and the cards. If one fails once it is wanted, the page reloads, but only after some quiet
  seconds with no sheet open, nothing to answer and nobody on the move (`src/newRelease.ts`).
- **`spare()`, `keepAsking()` and `untilThere()`** (`src/spare.ts`) are for all that the game goes on without: the board and everything on it, its finishes and textures, the towns, the world, the sound. It is
  asked for until it comes, and at once when the line is back. Some browsers never ask twice for a file that did not come. Then a notice offers a reload, and nothing forces one.

## Who draws, and who has the camera

- **`src/scene/stage`** draws every picture, at every level. `Painter.tsx` holds the only `useFrame` above 0. It draws the board, unless something has
  taken the stage with `stage.take(act)`: then that act draws, and may ask for the board as well. An act that fails is taken off and the board drawn.
- An act draws into a `LikeScreen`, which holds dot for dot what the screen would show, and puts it on the canvas with `Showing`. The canvas never
  changes size for it: a smaller picture uses part of the target.
- **The canvas gets a new size only just before a picture** (`src/scene/pace/lateSize.ts`), since a change of size wipes it. Until then the last picture
  is stretched, so whatever needs the size in dots reads it while a picture is drawn, not in an effect.
- **The finishing passes** are a download of their own (`src/scene/effects/finishing.ts`), which Low never asks for. It comes beside the board, and before a
  change of level is shown, so no picture is drawn without its finish.
- **`src/scene/camera/director.ts`** decides what the camera looks at. Ask for a visit with `director.ask(subject, why)`; `view()` in `store.ts` does so
  for dreams, `lookAt()` for what the player has pressed, which stays while others play, and `lookWide()` for the whole bay. `follow.ts` asks, at the lowest rank, to go along with a piece. The order of command is the reel, a hand on the picture, a question the table waits on, what the player asked for, what happened to
  them, what happened to others. One visit can wait.
- **`holdJudgement()`** in `src/scene/pace/FrameTimes.ts` keeps Auto and the resolution on Low from judging the machine by something heavy but short.
- `evening.share` in `src/environment/useEnvironment.ts` takes this player's own sky towards clear dusk.

## The world

Maps of real places are other people's work, so they are not in git and nothing here depends on them: with none, the game is as it was. They
come in archives listed in `world/world.lock.json`, each on terms of its own ([LICENSE-MAPS.md](../LICENSE-MAPS.md)). They are
attached to the release `world-1`. Bring them once to each checkout, and then `npm run dev` and `npm run build` find them:

```sh
npm run world          # fetches them from the release; -- --from <folder of archives> takes them from your computer
npm run world:trial    # unpacks the invented land in Chromium, from the real server; -- --maps .world for the real maps
npm run world:guard    # fails if map or survey data has got into git, a picture that carries EXIF, XMP, text or anything else besides the picture, or a film, a PDF or the like; -- --since origin/main looks into every commit since then too, and at what commits and tags say and what is pushed is called; "git config core.hooksPath .githooks" has it run before every push, and "git config tgw.unsaid <file>" looks there for names of your own that are never said
npm run world:folders  # reads the folders of the places built by hand before anything runs them; npm test begins with it
npm run world:studio -- top-table    # draws one of them with no map at all; docs/PLACES.md says how to build one
npm run world:places   # shows a place that has been built, close to; -- --check tries it at every level, -- --pictures <dir> saves pictures of it, -- --views <dir> of every place, -- --draw only draws every one, or a few on the invented land with --maps world/test
npm run world:shaders  # has a card make every shader of every place built by hand, at Low and High, and fails on any word of complaint
npm run world:journeys # has a journey begin by itself in a real game on the invented land, and brings people home; -- --keep <dir> saves pictures of the panels
npm run world:flight   # flies from a real game to a place and home, ten times, on this machine's graphics card; -- --loss, -- --times, -- --scenes, -- --place
```

- **A release holds only what has been published.** `.github/scripts/bundle.sh` fetches it afresh and never looks in `.world`.
- **`src/world/maps`**: `catalogue` knows which files are there, `store` fetches, shares, keeps and lets go of them, `mapWorker` unpacks away from
  the page, and `upload` and `squeeze` hand them to the graphics card a little at a time. `WORLD_DIR` stands in for `.world`.
- **The globe** (`src/world/globe`) is enamel and brass, in a cup with a lit band. It is made a little after the board has been drawn, from the map of the
  whole world alone, and takes the place of the usual globe between two pictures while nothing on the board moves (`src/scene/globe/useFineGlobe.ts`).
  The usual one stays for good without maps, with reduced motion, when the browser is to save data, when there is no graphics card, and once the card has given up.
- **`boardGlobe.hold()`** (`src/scene/globe/boardGlobe.ts`) gives the globe to a journey, which then turns it, and returns how to give it back.
  `ENAMEL` in `src/world/globe/enamel.ts` is how the ball looks. A planet that is to follow on from it unseen has to use the same.
- **`src/world/places`** holds the places. `gleneagles` is built by hand, and all others are drawn by `plain` from their packs alone. `place` makes one ready away from the page and draws it with a light and a tone
  of its own, leaving the renderer as it was. `detail` says what each level draws, `kit` is what any place is made from, and `light/halo` is the light
  that catches the camera, which no level may change. Which windows are lit and where each tree stands follow from the order in which chance is asked,
  so a change of order changes the place.
- **`src/world/places/plain`** needs a line for each place in `told.ts`: what it is called, how its houses look, and what we make up where the map has
  nothing to stand for it (`ours.ts`). Its worker levels the ground, finds where an arriving camera sees the place, and builds streets and houses whose
  windows are painted (`kit/finishes/facade`). Only the place's own building has windows that are built. Where the paintings of the ground are clear
  the maps show through. For a private home `home` leaves out everything but the ground and one house of ours, whatever the pack holds.
- **`src/world/planet`** is everything between the globe and a place: one sheet of rings about the place, drawn in units of the distance left, so
  that nothing is ever swapped for something finer. Its shaders are the approved ones. Look at any change beside the approved pictures.
- **`src/world/journey`** is the way there and back. `path` is the camera, `schedule` the time, `outing` what is drawn where, and `journey` puts them
  together as an act on the stage. The place stays on one line across the picture and the distance shrinks by the same factor each second.
  What stands on the way, such as a house right behind whoever arrives, lifts the camera over it, both ways (`liftOver`).
- **`src/scene/world`** is the board's side of it. `World.tsx` lends the camera, the globe and the stage, and has them all back however a journey
  ends. `WorldPanels` is what the page says. Only the player who flies sees it, nothing is sent to the server, and `needed.ts` says when the table
  calls them back. A place is listed, and a dream says "See where it is", as soon as its maps are in the build.
  The panels and the camera go only once a place is ready to be flown to (`useOuting.ts`). With nothing but the maps in `world/test` in a build there
  is an invented island to fly to, also without a graphics card for whoever wants the maps all the same, which is how `check.yml` tries the whole way.
- **When a journey happens** is in `src/scene/world/when.ts`, which knows nothing of the page: the moments worth one, the five that may begin by
  themselves in a game, and what brings somebody home. It looks at the player's own things alone, so that nothing about anybody else can be
  learnt from it. `useJourneys.ts` waits for a quiet moment with the place at hand, and `useWay.ts` says whether this player flies, is asked
  first, sees a still or has nothing at all. `game.json` is a whole recorded game for its test; the first lines of
  `backend/internal/game/journeys_test.go` say how it was written.
- **Stills** for whoever wants no movement are in `src/scene/world/stills`, drawn by the game from the invented land. Never put in one that shows a real map:
  the guard knows the approved ones by their SHA-256, so a new one needs a line in `tools/world/guard.mjs`.
- **Whose maps they are** never stands over the picture. The bar below it names OpenStreetMap and EOX, which both ask to be seen without a press,
  all through a visit. Everybody is named under "Credits" at each place in "Look round the world", and in full, with every source, licence and link,
  behind "Maps © OpenStreetMap, EOX and others" in the settings and on the first page, whether or not anybody has flown. `words.ts` adds in both that a public place has nothing to do with the game. Anywhere else has only its own words.
- **A new source** is added to `tools/world/sources.mjs` once its terms have been read, and to LICENSE-MAPS.md. Ask `refused.mjs` about every
  address before fetching from it: it turns away what lies beside files we may use and may not be used itself.
- **An archive carries its licences**: `LICENCES.txt`, which `writeArchive` adds, and the OpenStreetMap extract each place was drawn from,
  which `covers` in the list ties to its maps. They are listed as notices and stay out of the page. Unpacking an archive writes `LICENCES.txt`
  again and refuses one that differs, so a credit that changes in `sources.mjs` needs a new archive. `relicence.mjs` makes one with the
  words of today, and proves that no map in it changed. `extractFile` wants to know which spots are `clear` of private homes, and leaves out the rest.
- **`src/world/credits`** shows players every credit, with its links. Give it `creditsFor(place)` and `extractsFor(place)`.

## Towns

`src/scene/town/describe.ts` works out a player's whole town from one number for the towns and what everybody can see that they own. Every browser does so
for itself, so it uses whole numbers alone (`chance.ts`), and `npm run towns:engines` checks that all of them agree. `npm run towns:table` plays the
start of a real game and fails if its two towns are not to be seen, or cannot be gone to on a phone.

`src/scene/town/draw/town.ts` draws one: `drawTown(town, plan, colour, detail)` gives a mesh and two pictures of the town from above. It touches
neither the page nor three.js, so it can run in a worker. What comes back goes to the graphics card through `draw/upload.ts` in the game, and through
`raiseTown` in `draw/handOver.ts` for whoever is in no hurry, and is painted with the one material in `draw/material.ts`. `inTwoCalls` makes the mesh of
either: first how far away everything is, before the rest of the scene, and then the paint, which is dear, on nothing but what is in front.
`node tools/towns/weigh.mjs` weighs both parts. Under it:

- A town comes in 26 bags: the land, what is shared, what is owned on each of the twelve blocks, and the neighbours of each. What is owned goes by
  its own block alone, in ground `draw/shares.ts` keeps for it from the start, so nothing a player owns moves when they buy or sell elsewhere. A
  second thing on a block has the far end of it, and neither moves for the other, except that a good deal has the whole front until it has company.
  When the town changes rank, draw the shared bag and the neighbours again: neighbours keep their place and only gain storeys as it grows.

- `kit` holds the shapes. Everything is put into a `Bag`, which leaves out what is smaller than its `least`. That number alone tells a town seen
  from the board from one seen close to, so nothing may throw the shared dice only when it is drawn: use `r.apart()`.
- `recipes` has a building for every card: a base in `homes`, `trade` or `grand`, and the card's own joke in `tells.ts`. A new card needs a line there
  and one in `cards.ts`.
- `plans` holds the ground plans, which `node tools/towns/make.mjs` works out from the sketches in `tools/towns/plans`. Look at each from above
  (`--look <folder>`) before keeping it. Give a new one the next number, and raise `DEALT` in `plans/index.ts` when every kind of town has it. A game
  must keep the `DEALT` it began with beside its seed and give it to `planFor`, or its towns could move to other ground halfway through. A game that
  kept nothing, or 0, counts as having two; one that deals from more than the page has gets an error, not another town.
- `draw/detail.ts` says how finely each level of quality draws. `draw/town.test.ts` holds them to their triangles and memory.

`node tools/towns/shoot.mjs <list.json> <folder>` takes pictures of towns by dusk, to be judged by eye; its first lines say how. A look
with `time` also says how long the graphics card takes without the towns, and what the towns add: the quickest quarter of that many pictures of
each, and their middle. Give a `level` to finish the pictures as the game does on it, and `once` to leave out the first call. It serves only the folders a picture needs; name any other in `TOWNS_ALLOW`.

What towns added on one laptop, at 1440 by 900 and with each level's own finish, in thousandths of a second (the middle of 24 pictures; six views of
one town close to, one of six towns from a player's seat). No phone and no other graphics card has been measured, and a card that skips what is
hidden by itself may gain less.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| One close to, in one call | 10.2 to 22.1 | 13.4 to 24.1 | 12.1 to 21.3 | 56 to 140 |
| One close to, in two | 3.8 to 7.8 | 5.8 to 8.2 | 6.3 to 8.1 | 29 to 96 |
| Six from the seat, in one call | 4.3 | 6.6 | 6.4 | 8.7 |
| Six from the seat, in two | 2.0 | 3.3 | 3.3 | 6.4 |

Some of that is sea and sky that a town hides, which then need no painting. Without either, an earlier measurement had one close to at 6.9 to 11.5 on
Low, which is more than the 8 we wanted.

### On the board

`TownsOnBoard.tsx` fetches the rest once the board has been drawn, and leaves the game without towns in the reel, where there is no graphics card, and
if none could ever be drawn. A window held upright shows none of them from the seat, so there they are begun by `onDemand.ts`: with the first wide view, the first visit
that is asked for, `askNear`, or the first building the player comes to own. After that:

- `residents.ts` says who has a town and in which of the six places (`TOWN_PLACES` in `layout.ts`): everybody's own is in the one seen best. `clearest.ts` works that out from how
  much of each island the table, the house and the dreams leave clear, once for a game, so no town moves when the window changes. `state.streets` says how many were dealt.
  Somebody who leaves keeps their town, but only in pages that were open then, for the server forgets them.
- `seed.ts` has the only thing that knows where the seed comes from: `state.townSeed`, or what was dealt onto the board for a server that sends none.
- `Keeper.ts` has the towns drawn one at a time, my own first, by `worker.ts`, through `studio.ts`. `draw/redraw.ts` keeps every piece with a key of all
  that it is drawn from, so only what has changed is drawn again, and only that part of the two pictures. `draw/upload.ts` hands the result over, half a megabyte to a picture at most.
- **When a drawing fails**, or the worker says nothing for 30 seconds, that town is set aside and tried again after longer and longer waits. What stands stays, and the others go on. The
  game goes without towns only if none was ever drawn, and even then tries again when the network is back. Nothing is begun or handed over while something else has the stage.
- **When the code cannot be fetched**, whoever waits for a town is told so and may try again (`useFetched.ts`, `giveUp` in `guide.ts`). The page also reloads for a missing part, at most twice for one release.
- `fetched.ts` has the worker fetch `works.ts` and `recipes/grand.ts` only for a town that has a public work or one of those buildings. Whoever else draws towns, as the
  tests do, calls `fetchAll()` first. `npm run budget` counts `TownLife` with the towns, but not what a worker fetches later.
- `towns` in the preset names the level in `draw/detail.ts`. One town at a time is drawn finely: whichever the camera is close to or has been sent to.

**The handle**, for whatever moves in the towns, is `boardTowns` in `handle.ts`. It brings no three.js and none of the towns' code with it, and all of it is
safe to call where there are no towns:

| | |
| --- | --- |
| `whereIs(playerId)` | Where a town stands, from the start of the game, or null |
| `block(playerId, plot)` | The middle of a block's ground on the board, which way its front looks, its size and how high the highest thing on it is, once the town has been drawn |
| `raise(playerId, plot, share)` | 0 sinks what stands on a block out of sight, with its shade and its lamplight, and 1 puts it where it belongs. Kept through every drawing |
| `hold(playerId)` | The town stays as it looks now, as while something that was sold is still going. Its near form may still come, of the same moment. Returns how to let it catch up |
| `askNear(playerId)` | Has it drawn finely before a visit. Returns how to end that |
| `shown(playerId)`, `watch(…)` | What can be seen now, with the shapes and the light it is drawn with, and a call whenever another drawing has taken its place |

For something that arrives, `raise(id, plot, 0)` as soon as the news comes, wait for `watch` to say that the new drawing is there, and then raise it to 1.
For something that goes, `hold(id)` before the new state is drawn, sink it, release the hold, wait for `watch` and raise what grows there.

`node tools/towns/look.mjs <folder>` shows the towns of whole games in the real page, says how long they kept it busy, and with `--leave` what is left on the
graphics card after a game. Its first lines list the rest. `botGame.json` is a whole game with what only each player may see, for the test that no town gives it away.
What no bot met with, `secrets.test.ts` makes up; `go test ./internal/game -run TownsGame -update` writes another.

### What happens in a town

- `changes.ts` says what there is to see of a step in the game: what goes up, grows or goes, block by block. The towns themselves are always drawn from
  the state, so a page that is told of nothing has the same ones.
- `beacon` shows it. `Shows.ts` keeps time, `Beacon.ts` is the light and `rise.ts` how far a building has got. They meet the towns through
  `grounds.ts` alone; `onBoard.ts` fits that to the handle. `Rising.ts` lays a block course by course, as the preset's `arrival` says, from the shapes of the town
  that is on show, while the town's own copy of it is kept down. What goes is seen to go before anything comes, since it holds back the drawing.
- `visits.ts` decides when the camera goes, and makes way for the table. `flight.ts` has the angles and `Coach.ts` borrows the camera (`camera/loan.ts`).
  `Escort.ts` sends it off and home, and `hands.ts` listens to fingers and keys. `escort.test.ts` holds it all to a whole game, which `go test ./internal/game -run TownGame -update` in `backend` writes again.

`node tools/towns/arrive.mjs <list.json> <folder>` takes pictures of a building on its way up or down on a stand of its own, and `node tools/towns/live.mjs <folder>`
in the real page, with the camera and the table. Their first lines say how.

## Graphics levels

`src/settings/presets.ts` says what each level draws. The scene reads those fields and never asks which level it is, so a new effect belongs to
a field.

- **High** and below draw one pixel for each on the canvas. **Ultra** draws up to four and shrinks them (`resolution.ts` holds its budgets of
  pixels and samples), with its own stone and timber pictures (`src/scene/textures/finest.ts`, fetched only for it), soft shadows, water that
  follows each reflection, and light handed on between surfaces.
- A phone, or a machine with little memory, gets a smaller Ultra (`compact.ts`). A graphics card that gives up on Ultra comes back to High.
- **Auto** steps on measured frame time (`governor.ts`). It tries Ultra only on graphics cards known to be strong, and keeps it only while it
  is about as smooth as High was. What it learns about a device is kept there for a week (`learnt.ts`), so the next visit begins at the right level. Each
  level is also tried out as soon as it is shown (`CardTime.ts`), where the browser can say how long the graphics card takes.
- **A card that falls behind lets go of dots**, a few at a time, before Auto gives up a level (`LowResolution.tsx`, `fewerDots.ts`). From Medium up it never has
  fewer than one for each point of the page, so only a dense screen has any to spare, and it never takes them back. The board and every place find their own
  number. `Load` asks the card every now and then. Once the board has let go of some, Auto also gives places the plainer things of a phone.
- **Pace** (`src/scene/pace`) draws about 60 pictures a second while something moves or a hand is on the picture, and about 30 while only the
  water, sky and flames do, always on every nth refresh so that the steps stay even. Whatever moves says so with `useMoving`, or it is drawn
  at 30. Auto is told only of pictures drawn at full pace, so it never takes resting for slowness.
- The strongest graphics chip in a laptop is asked for only when the player has chosen Ultra (`chip.ts`). A canvas
  keeps the chip it was made with, so the settings ask for a reload when the choice goes into or out of Ultra.
- Shadows reach the board and the house. What stands further out is drawn `beyond` and follows the light over the picture of itself from above
  (`src/models/materials/shade.ts`), in as many steps as the level's `shade`.
- **A change of level is made ready beside the picture** (`src/scene/change`). Auto or the player sets `activeQuality`, `LevelGate` fetches what the level
  needs and sets `drawnQuality`, from which everything in the scene is made (`useQuality`), and `ShaderWarmth` has the graphics card make it all ready, a
  little at a time (`preparation.ts`). Until it sets `shownQuality` (`useShownQuality`), the `understudy` is on the canvas: the old shapes and
  materials, in the places of the real ones, kept on the card however soon somebody lets go of them. So use `useShownQuality` for what belongs to the
  canvas or changes something that both levels draw with, and `whenUnseen` to let go of what the scene holds but no mesh does.
- **Never wait for the graphics card without an end**: some say of a shader for ever that it is not ready, and a card may give up. `patience` says whether to go on
  waiting, and `compileFor` has it within. Tell that one what is still `wanted`, or it makes what nobody will see. `npm run levels -- --stuck 30` imitates such a card.
- Whatever joins the scene later passes the gate (`newcomers.ts`), which keeps it back until its shaders are there. What somebody else draws with a
  renderer of their own goes through `rehearse` first. `dreamStandIn` has the shaders of the dreams made before the dreams are there.
- **A light more or fewer makes every shader in the scene anew.** Keep a lamp that is out, as `ActiveSpace` does. Several change parts of three.js by name:
  `finestShaders.test.ts` and `contactShadow.test.ts` notice if a new release renames them, and `patchShader` fails by itself in a test.

## Seats and tabs

A seat's token lives in `sessionStorage`, so a reload returns to the game and a second tab is a second player. It is also kept
in `localStorage` for a tab that was closed and reopened; tabs ask each other which seats are in use before taking one.
Invite links look like `/play/K7QMR`; older ones, `/?room=K7QMR`, still work.

## The table

A game is played on a table, in `src/ui/table`. `design/table/rules.md` says what lies on it when, and `places.ts` alone where, at any size.

- **`Layout.tsx`** lays it: the move, this player's things, the place cards and the corner. `turn/useMove.ts` says what a turn is at, and `stages` has what is drawn for it.
- **A card** is a form in `forms`, chosen by `ui/logic/formOf.ts`, and fills a `PaperCard`, which gives way by itself on a phone. All cards are one download (`stages/cards.tsx`).
- **A thing** has a face in `faces`, and what is new about it is in `ui/logic/slips/homes.ts`: which thing, in how few words, and for how long. Pressed, it opens a sheet (`OpenedPanel.tsx`).
- **What only one player may know** comes in `mine`. Whoever draws something that others see is given a `PublicPlayer`, and `private.test.tsx` looks for what has slipped through.
- **What moves** is in `moving`, a download of its own that nothing waits for. `settings/calm.ts` tells the styles when nothing may.
- **The camera** keeps clear of what `Cover` puts in `useBoard.cover`.

## The reel

`/about` shows a newcomer how the game goes, one line at a time. `src/reel/script.ts` is all of it: what is on the board, where the camera
stands, what is said, for how long, and what each press leads to. `projector.ts` runs it, `board.ts` lends it the store that everything on
the board follows, and gives it back, and `shots.ts` places the camera. Nothing it does reaches the server.

It lies on the same table as a game: `Table.tsx` lays the things and the move from `src/ui/table`, without the other players, and `frame.ts` says
what room the words take and what is left for the picture. A beat has nothing on the table, its `things`, or the `move` as well.
`npm run table -- "o "` draws every beat at every size and measures it.

What it shows is what the rules do. `backend/internal/game/reel_test.go` plays each moment through the engine and holds `moments.json` to the
result. After changing a rule, a card or the state's shape, write it again, then read the reel's words against it:

```sh
cd backend && go test ./internal/game -run Reel -update
```

## New releases

Two releases can be open at once, and the first letter of a room's code says which one the room is on. `/play/CODE` gets that release's page
and `/ws?room=CODE` its server; `/` and a plain `/ws` get the newest. A page must only ever talk to its own server, so before going to any seat
`src/net/connection.ts` asks for the page at the room's address. If it is another than the one running, the page reloads there, and where the
player was going crosses the reload in `sessionStorage` (`src/net/carried.ts`). When a finished table plays again after a newer release has
opened, the old server answers `moved` with a seat on the new one, and the page goes there the same way.

After a dropped connection comes back and the server has answered the rejoin, `src/newRelease.ts` asks for the page at this address again and
reloads if it has been replaced. The seat is kept. If the game has gone, the reason crosses the reload too and is shown once.
