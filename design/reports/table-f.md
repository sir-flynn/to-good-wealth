# table-f: the beginnings

Branch `claude/table-f`, from `origin/claude/table` at `9d88c6a0`.

## Done

- **First page**, as B-Welcome: one paper with the name, *Create a game* and five boxes for a code, *Watch the introduction*, and the small print along the edge of the table. An invitation, an error, connecting and good night lie on the same paper.
- **Lobby on a laptop**, as B-Lobby: place cards along the top, the dream large with a row of others under it, the race and your piece at the right. A place card opens: what somebody saves for, what they go round as, and for the host *Remove*. Free seats are outlines, and the first one adds a bot.
- **Lobby on phones**, upright as B-LobbyPhone and on its side by the same rules: everybody in one row, two pages, *Start the game* or *I'm ready* always in view. A host begins on *The table*, a guest on *Your choices*.
- **All 31 dreams** and **the picker of pieces** are sheets. Looking closely has one strip along the edge with the way back.
- **Settings, How to play and Games on this device** are on paper, in the old frame as well. Settings stay beside the picture, so that a change to it can be seen.
- `ui/help/Sheet.tsx` opens an `Opened` anywhere, with or without a table round it.

## What differs from the drawings, and why

- **The logo and the words beside it hang from the top on dusk**, not over the middle of the board. The real sky and water are too pale to read on, and the board would lie under the words. The icons at the top right have dusk behind them for the same reason.
- **On a laptop the table begins higher in the lobby** (232 from the foot, not 100), so that *31 dreams* and what is waited for stand on it and not on the water. On a phone it begins at the top, as no board can be seen there.
- *Leave* is in the lobby and is not drawn. It stands at the end of the line that says who is waited for; on phones on *The table* and in Settings.
- The chosen dream is in the row too, with a lamplight outline, so that pressing one moves nothing. Low laptops (under 740 high) have no row, only *See them all*.
- Under the race stands the whole sentence of today, which a test asks for, and not only its second half. The dream is *Worth £8m in this game*, as today, which says nothing of a real place.
- Your piece is its own picture, not a drawing. The flag's 80 is not at the top, as the race says it.
- On phones the place, the story and the worth of a dream are in *See them all*, not on the first view.
- The name of the settings button on phones is *Settings, sound and help*. With "and leave" in it, `smoke:bots` would find two ways to leave.

## For the one who joins

- **`Opened` stands at the top of a phone, not at its foot**, whenever it is not as high as the window: a browser gives a modal dialog `top: 0`, which wins over `bottom`. It also loses the margin of its *Close* on a laptop where `.button` comes later in the styles. `Sheet.module.css` mends both for F. The base's `Opened.module.css` should have it for everybody, and then those two rules can go.
- **`npm run table` cannot draw anything that asks whether there are maps** (`virtual:world-there`), as it builds without the plugin `world()`. `tools/table.mjs` is the base's, so it was left alone. Instead `FirstPage`, `LobbyTable` and `SettingsSheet` are given the corner, the credits and `WorldChoice` from outside, and F's moments have stand-ins for those three. With `plugins: [world()]` in the tool, the moments could draw the real ones.
- **No use left, and not F's to delete:** `src/lobby/Panel.*` (0) and `src/reel/Invitation.tsx` (O).
- `scene/camera/insets/before.ts` no longer uses `closeUp`; `index.ts` still hands it over.
- The lobby is a download of its own now, fetched as soon as the first page is there.
- No piece owns `src/pieces/picker`. Its two style sheets were changed lightly, for its focus and the chosen colour to show on paper.
- `docs/DESIGN.md` says that a mute button is always on screen. Before a game it is now inside the settings under 1280 wide.
- `SettingsButton` (A) plays the sound of a sheet opening, and so does `Opened`, so it is asked for twice.

## Looked at

`tools/table/moments/f.tsx` has 19 moments, and `npm run table -- f --keys` finds no fault in its 215 pictures at all 13 sizes: every control reached, its focus seen, less motion. Gone through by eye: most of them at the four main sizes, some at the others, with six names of 20 letters, one dream chosen by five, the longest dreams, and a host alone. The real game was looked at too, drawn in software, at 1366x768, 390x844, 390x664, 844x390 and 667x375: the first page, an invitation, host and guest, the picker and looking closely. After a sheet, and after looking closely, the focus is back on the button that opened it.

Ugly but whole: at 320 wide the crew takes two rows; at 960 by 560 the race has to be scrolled.

## Figures, gzipped

| | Before | Now | Limit |
|---|---|---|---|
| The first page | 125.7 KB | 121.3 | 133.2 |
| The lobby, by itself | in the first page | 15.3 | |
| The table | 118.1 | 120.0 | 142.2 |
| The board | 408.4 | 408.7 | 461.7 |

`npm run measure` against the build before, on Low, four starts each, drawn in software, so it says little of a real graphics card: the first panel after 0.1 s in both; the board after 1.3 s before and 1.4 now, with spreads that overlap; 876 KB fetched before the board is drawn, and 898 now. By the time of a game it is 1,465 KB before and 1,596 now. I take the difference to be the nine pictures of dreams that the lobby shows at once, which used to wait for a tab.

## Checks

Here, all passed: `npm run typecheck`, `npm test` (3,333), `npm run build`, `npm run budget`, `npm run table -- --keys` (358 pictures, the base's too), the owners for F, `world:guard`, `smoke`, `smoke:bots` on all three screens and `smoke:phones`, in Chromium. The smokes ran before the last commits, which changed only how the lobby is fetched and the styles of narrow phones on their side. The server was not touched.

**Check on `e8d0b39d`, the last commit but for this report: every job passes but `TestEveryOtherRace`** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53079602001)), which was known: 80.4% and 81.1% for the two races of two without the running start, as before. The games in Chromium, Firefox and WebKit, the journeys and the towns are among those that pass.

The run before found one fault of F's: `npm run resize` opened the settings by the exact name *Settings*, and under 1280 wide they have sound and help in their name now. The tool, which no piece owns, looks for the beginning of the name instead. What it tests is as it was.

Changed tests: `keptGames.test.tsx` asks for *Games on this device* in place of *Past games*, which is the drawing's name. `NAMES.newHere` is *Watch the introduction*. No test was weakened or skipped and no limit raised.

## Left

- The pictures of all sizes are in Check's artifacts, `pictures-chromium`, in `table`, and those of the real game beside them. They are kept for three days. Nothing was seen on a real phone or with a real screen reader.
- Movement and dealing the place cards one by one are P's.
