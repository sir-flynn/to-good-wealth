# table-mend-1: the shared parts of the table, mended

Branch `claude/table-mend-1`, from `claude/table` at `0104f7f9`. All eleven points are done. Check is green on `0cf59c77` (its `headSha`, confirmed), three browsers included, but for `TestEveryOtherRace`, as known: 80.4% for the short race of two, 81.1% for the normal one ([run 53111370920](https://github.com/sir-flynn/to-good-wealth/actions/runs/53111370920)). This report is the only thing after that commit.

## What is done

| | Cure | Held by |
|---|---|---|
| 1. Reload for an early fetch | A part that fails beforehand is no longer missing. The page is mended only when the part is wanted, once at a time, and not while a sheet is open or it is your move | `part.test.tsx`, `newRelease.test.ts`, a browser |
| 2. Words on a paper | `PaperCard` starts at its beginning when there is news, and fades where there is more | `table/mounted.test.tsx` |
| 3. Folding by keyboard | The focus goes to *Show the card*, and back to the move. A small card of somebody else's turn gives it back to *See the board* | the same, and a browser |
| 4. Focus on the title | `useDialog` puts it there for every sheet, and the lobby's place card uses `useDialog` too. `keys.mjs` looks before it moves the focus | the same, and `npm run table -- --keys` |
| 5. Notes beside a paper | A dusk plate each, from the styles of `MoveCard`. `Waiting` is unchanged | `npm run table`: words in the move without a ground of their own are a fault now |
| 6. Bars of the shares | Counted from the last report | `table/mounted.test.tsx` |
| 7. Players on the podium | The outline is a button, with the name and the colour in it | `over/mounted.test.tsx`, a browser |
| 8. Settings in the finale | The sheet is kept by `WinScreen`, so it stays open as it was. After it, the focus is on the heading of the results | the same |
| 9. Your own row | "What you run pays" | `people.test.tsx` |
| 10. Measuring | See below | `table/mounted.test.tsx` |
| 11. Dead code | See below | types and tests |

The new tests for 1 to 4 and 6 to 10 were also run against the old code, and failed there. Effects run in them, on a small page written for it (`ui/logic/testPage.ts`), so there is no new library.

## Where it differs from the task

- **No `preventDefault` for an early fetch (1).** Vite then goes on without the styles that failed, and the part would be drawn bare later. Instead whoever fetched beforehand names the very error it got, and the listener looks a moment later. So a part that is wanted and fails at the same time is still mended, which a rule of "while something is fetched beforehand" would have missed.
- **The introduction had the same fault**, when the pointer came over its button. It is a `partOf` now (`reel/part.ts`).
- **"An open move" is any move of yours.** An offer half made is known only to the page, and is part of it. Somebody who plays on all alone always has the move, so there a part that is missing waits until they reload.
- **`faces/shares.tsx` is H's.** The task names it, so two lines and a comment were changed there. H's branch had not touched it when I looked.
- **A test was changed, as it asked for the fault:** `ending.test.tsx` wanted nobody on the podium to be opened. It now wants the button, and no second card.
- **A deal on its side:** with notes under it the title ran out over them. The emblem gives way first now.

## Measured (10)

A game of one person and five bots at 1366x768, the processor slowed six times and the board hidden, 75 seconds, twice, old and new side by side. 37 to 52 messages each, so these are rough.

| For each message | Before | Now |
|---|---|---|
| Observers built | 4.0 and 4.4 | 0.3 and 0.2 |
| Heights asked for | 11.3 and 12.3 | 7.6 and 3.3 |
| Layouts of the page | 1.0 and 1.1 | 1.0 and 1.0 |
| Time in layout | 2.6 and 3.1 ms | 3.2 and 2.8 ms |

**The needless work is gone, but no time was won that I can measure.** The page is laid out about once for each message either way, as the message itself changes it. `useStill` also drew the whole table twice for each message, and now draws it once.

## Dead code (11)

Taken away: `_closeUp` in `insets/before.ts`, `useSceneInView`, `isWeighing`, `marketOpen` and `sourcesAmong`. The last three were read by tests alone. The tests of the market and of the count now ask what the game asks; the one of `isWeighing` went with it.

Left, and why:

| What | Why |
|---|---|
| `insetsFor(…, closeUp, …)` | Nothing reads it any more, but N's `Celebrations` hands it over. It can go when N is in |
| `Answers`, `Figures`, `Bars`, `BoardOutline`, `Emblem`, `emblemOf` | Wait for H to N |
| `filedUnder`, `newsCount` in `logic/slips` | H's slips |
| `atPost`, `PLAYLIST_IDS`, `upwardFace`, `raiseTown`, `drawTown`, `fetchAll`, `toEarth`, `mayShare`, `builtPlaces` | Read by tests and tools alone, and not of the table |
| `holdsHash` and `tracked` in `tools/world` | No other file reads them, and they are not of the table |
| Some 60 names in `src/ui`, `lobby`, `choosing`, `settings`, `reel` and the camera that are exported and used only in their own file or by tests | Not dead, only `export` too much. Changing them would touch the files of many pieces |

They were found by a search for names, which cannot see a name that is put together while the page runs.

## Looked at

- `npm run table -- --keys` at all 13 sizes. The only faults of the full run were 13 about one moment, *e present*, where the tool itself presses something inside the sheet; it is marked so now. After that only what had changed was drawn again here.
- Whole games against a bot on a laptop and upright, `smoke`, and `smoke:phones`, all in Chromium and all to the end.
- In a browser by itself: folding and back with the keyboard at 390x844 and 390x664; words read to their end; settings opened in the finale and closed over the results at 1366x768 and 390x844; a player opened from the podium.
- **The file of the results blocked in a real game**, its script and then its styles: the old page reloads in mid-game, the new one does not. At the end it reloads once, and the results are there after 2.5 seconds.

How it looks: the plates under a paper read as one family with the things on the table. On a phone on its side a deal with two notes has room for two or three lines of its words, and the rest is scrolled to.

| Gzipped | Before | Now | Limit, not moved |
|---|---|---|---|
| The table | 137.9 KB | 138.3 | 142.2 |
| The end of a game | 15.7 | 16.0 | 20 |
| The first page | 124.2 | 124.3 | 133.2 |
| The board | 408.4 | 408.4 | 461.7 |

## A tool that was red once

The run of Check before the last one, on `bed8375b`, failed in `smoke:bots` on an upright phone in Chromium: *Shares* was not there. The bot had gone first and won its dream while the tool went through the sheets, and the card with that news rightly leaves two things on a small table. The tool now goes through the sheets of a small window only once the dice are in the player's hand (`tools/botGame.mjs`, a file of A's). Five games were played with it here, in one of them the bot went first, and none failed. The bot did not win its dream that early in any of them, so the very moment has not been seen again; the cause is read from the log.

## Left

- No real phone and no real screen reader was tried.
- No form on paper is in the game yet, so 2 and 5 were seen on the made-up deals of `npm run table` alone.
- The browser here is a little older than the one that Playwright asks for (159, not 161). Check uses the right one.

**For H to N:** a `PaperCard` scrolls, fades and starts again by itself. What stands beside it in the move gets its plate without doing anything. A sheet made with `useDialog` needs only a heading with `tabIndex={-1}` that its `aria-labelledby` names.
