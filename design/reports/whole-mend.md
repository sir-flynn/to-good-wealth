# whole-mend: what the joining left open

Branch `claude/whole-mend`, from `origin/claude/whole` at `c976b08`. Page, tools and `check.yml` only: the server is unchanged.

## 1. The empty board

**Proved.** A canvas is wiped by any change of its size. Where React took the new size after a picture had been drawn, or while the picture was held for a new level's shaders, nothing was there until the next one. On the old page the board
was empty at the end of the turn after 12 of 12 changes, on each of the three levels tried (Low, Medium, High), and once stayed so for 637 ms.

The renderer now only takes note of a size, and gets it just before a picture is drawn, in the same turn (`src/scene/pace/lateSize.ts`). Until then the last picture is stretched. A journey reads the size at the picture too.

`npm run resize` changes the size and the number of dots on every level and reads the canvas back before the browser can show it: none was empty on any of the four. It is in Check.

## 2. Listeners

**Most of it was the measuring tool.** `takeTurn` in `player.mjs` kept every button that it had pressed, and with it the whole panel: 19 listeners and 93 nodes a game here. That is probably also the 3 or 4 of the last report, whose script is not in
the repository, so I could not check. The page itself kept a listener for each dream it had fetched, and one for every 0.4 seconds that the finer globe waited for a quiet moment. Both let go now.

Five games in a row on the real server, with rematches: **295 listeners and 361 nodes after every one of them**, and 296 in Check. Memory went 16.1, 16.9, 17.4, 17.3, 17.6 MB. What was added after the second game is the dreams that are kept on purpose, 14 at most, and
compiled code. `npm run games` does this, and is in Check. It tests listeners, not megabytes.

## 3. Download

**The board weighs 412.0 KB of 461.7, 49 less than before.** The finishing passes are a download of their own (`src/scene/effects/finishing.ts`): none on Low, and without the second smoothing of edges on Medium. They are fetched beside the board, not
after it, and before a change of level is shown, so nothing is drawn without its finish. **High and Ultra fetch as much as before**, only in more files. The new part has a limit of its own, 52 KB, and weighs 49.1. No limit was raised.

## 4. The journeys

A place is handed to the card a little with each refresh of the screen. The board was to leave the card two thirds of that time, but went by the refreshes, so a slow machine drew the whole board at every one. A player with a slow computer would have
met it. The board now goes by what its pictures really cost (`resting` in `pace/backlog.ts`), and never rests for more than a second after one. The finer globe is made in the same way.

Timed in Check, both pages side by side on one machine, two runs:

| From the end of the turn until a journey begins by itself | Before | Now |
|---|---|---|
| First machine | 82.0 s, 802 pictures | 23.5 s, 128 pictures |
| Second machine | 100.8 s, 890 pictures | 20.6 s, 102 pictures |

`claude/journeys-mend` took 106 and 124 s where `claude/whole` beside it took 178 and 153, so the joined page was slower, but GitHub's machines differ by more than that: 96 to 235 s in another run. The wait was not lengthened.

What is still slow is the finer globe on Medium drawn in software, two minutes before and now. Such a machine is given Low unless somebody chooses otherwise.

The journeys have **a job of their own**, which says where the time went (`TELL=1`).

## 5. The towns' shaders

They were prepared with an empty shape, and three.js makes another shader for a shape without normals. So the right ones were made in the middle of the game, 8 of them. Now they are made in the lobby, one to a task, and kept from game to game. A
start of a game also added a lamp, over the space in play, for which **every shader of the board was made again**. It is there from the first now, unlit.

Longest the page was busy with its towns, by `look.mjs`, one or two runs each and with other browsers at work:

| | Before | Now |
|---|---|---|
| Two players, Medium, close to | 15.9 and 19.2 ms | 4.6 and 7.8 ms |
| Six players, High | not measured | 8.2 ms |
| Two players, Low, close to | not measured | 10.0 ms, 8.0 of it a playing piece shaped for its statue |
| Upright phone, Low | not measured | 9.2 ms, 8.5 of it a shader |
| Shaders made once the game was on, Medium | 29, 8 of them the towns' | 6, none the towns' |

**So 8 ms is not kept everywhere.** An upright phone fetches the towns only when they are wanted, as before, so there the shaders are still made then. The piece on Low is not a shader, and I left it.

## 6. Looked at

Chromium drawn in software, with names of 20 letters. The console had nothing in any of them.

| What | Where | How it looked |
|---|---|---|
| The finale page by page, with and without motion, by button and by keyboard, and the results | 1366x768, 390x844, 844x390 | "bot" broke in two beside a long name. Mended and looked at again. The rest good |
| A finished stay in a hotel | the same three | Good. On a phone on its side the last lines have to be scrolled to |
| High | 900x560, six players | Good |
| Ultra | 844x390 | Good |
| A town close to, Medium | 1440x900 | Good |

**Not looked at: the pictures of Firefox and WebKit.** Check keeps them, but the machine this was done on may not fetch from where GitHub stores them, and has neither browser. Check plays its games in both. **High and Ultra** were seen at small sizes
only, and not on a full laptop screen.

## Checks

**Every job of Check passes** on `30cd50f`, the last commit with code in it (run 53047424453). The journeys took 5 minutes there, against 13, though on another machine. Here `go vet`, `go test ./...`, `npm run typecheck`, `npm test` (2,982 passed), the
build, the budget and the guard passed too. After that only a line of style for phones and two of the new tools changed, and of the tests just those of `src/ui` were run again here, and all by Check.

Check failed three times on the way:

- **WebKit on phones** found a real fault. On a short phone held upright, "Somebody has asked for a pause." hung under "Your town" and covered "See the board". That button stands at the left there now. Looked at on 390x664, 360x740 and 390x844.
- **`world` ran into its 20 minutes** as GitHub took 11 and a half to install the browsers, and `games` was too strict: the count goes up and down by one without growing. It now fails when at least one is kept of each game, so a single
  listener kept once would pass.
- **`resize`** ended on the size it began with, so a machine too slow to see the changes between waited in vain. It now ends on a size that stays, and waits for the board in it.

No test was weakened or skipped. One test asks for `spareRising(…).meshes` where it was `.group.children`, as the function now gives back a list.

## Left

- Somebody should look at the pictures of Firefox and WebKit in the last run of Check: they are kept for three days.
- The two places in item 5 that are over 8 ms.
- Nothing here was seen on a real graphics card: whether the first picture of a town, a change of level and the start of a game are smooth there is still to be judged.
