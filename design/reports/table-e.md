# table-e: people, the race, the plate and the post

Branch `claude/table-e`, from `claude/table` at `9d88c6a0`. **Join `claude/table-e-clean`**: it holds the same files in one commit. The first commits of `claude/table-e` have a pennant drawn in a way that the guard of the maps takes for the outline of a place, and the guard looks at every commit. The pennant is drawn another way now, the guard is as it was, and no history was rewritten. So on `claude/table-e` itself the guard stays red for that alone.

## Done

- **A place card, opened** (`B-Place`), under its own seat, with a neck up to it and the other seats unmoved. It is given a `publicPlayer` and the scores, and nothing else.
- **Everybody** (`B-StandingsPhone`): rows in the order of the seats, one open at a time, *The race* and *Close* at the foot. To begin with, the row of whoever is playing is open, or else that of the first of the others. Cash is only in the row that is open.
- **The race** (`B-Race`): one pole and one scale for all, your next points, the quarters, the landmarks, *Finish early* on your own turn before the dice, and last what may come out, with "Only you can see this". After the end it holds the podium as before.
- **The plate**: what people think of you and what moves it on the left, who counts on you and the honours on the right, and *In court* as a tab. `Reputation`, `In court` and `Counting on you` are in `MOVED`.
- **The post**: *What has happened* and *Your letters* as two tabs. A letter opens beside the list, and on a phone in its place, with the focus going along.
- **Landmarks** on two pages of paper.

All of it is used in the old frame too, at the size of the window. There the list of everybody still ends with what has happened, as the old frame has no envelope.

## For the one who joins

1. **A place card needs two calls.** `OpenPanel` takes a name and no player. In `onOpen` of a `Seat`: `atSeat(player.id); open('table')`, from `ui/players/at.ts`. With `open('table')` alone everybody is listed, which is right for the crew row of a phone.
2. **The envelope** opens `letters`. It starts at the letters once there are any, and else at what has happened. `atPost('log')` or `atPost('letters')` just before says which.
3. **The covers of an opened thing are in `ui/players/Sheet.module.css`**: tabs and *Close* outside at the right, the band of dusk, the left column. They reach into `Opened` from outside, by the order of its parts, because `Opened` belongs to 0. If B, C and D have done the same, one of them should go into `Opened`.
4. **Three faults of `Opened`, mended only for these sheets.** On a phone the browser hangs it from the top of the window and not from its foot (`top: auto` is missing). On a laptop its `max-height: inherit` takes the browser's own margin off twice, so the paper is 38px short. On an upright phone the word that somebody needs you stands above the sheet, and so partly or wholly outside the window. There are moments for the last (`e needed …`).
5. `--swatch-edge` gives a pale piece an edge on paper. A card of paper that shows `QuarterList` needs it too.
6. *Pause*, *Go to bed* and *Leave* are no longer in the list of everybody. They are in the settings, in both frames. F must keep them there.
7. `owners.mjs` has one new line for `court/inCourt.ts` and has lost that of `ReputationDetail`.

## What differs from the drawings, and why

- A point for the name is worth 1 and not 5, and sums among the next points are short (£5.36m). Both are what the game says. The landmarks have the names of the game.
- Under the bars stands also what somebody has in hand for quarters, and beside each name the place. The old sheet had both.
- A quarter keeps its whole sentence: who runs it, what it pays and where you stand. It takes two lines where the drawing has one, so the right page scrolls on a laptop of 768.
- Dreams are the pictures of the game and not drawn flat, as the plan says.
- A seat behind an open place card cannot be pressed: the first press closes, the second opens.
- Not drawn, and made to match: everybody on a laptop (640 wide) and on its side, the plate, the post and the landmarks.

## What was on the old list of players and is not on a card now

Who counts on somebody else, what they do for a living, and how long their fifteen minutes still last. None of them is in `PublicPlayer` or on the drawing. `WhoCounts.tsx` has no use left, but `relying.test.tsx`, which is J's, still tests it, so it stays. If the minutes of fame should be seen by all, `public.ts` has to let them in. "Your points so far" has left the plate, as the race has it.

## Tests that read differently

The order in the race is that of the seats, so the place now follows the name in `race.test.tsx` ("Bea 1st 15"). "No points yet." is looked for with somebody in The Good Life, as in The Grind the line says how near they are to leaving. `private.test.tsx` has the place card and the row, drawn from a state full of marked facts. `people.test.tsx` is new: the edges of names and sums, somebody away, a bot, a player who has left, no race, a case without a name, and the last lap.

## Looked at

`npm run table -- --keys` is clean: 25 moments of this piece at 13 sizes, 325 pictures. I looked at them by eye at 1366x768, 390x844, 390x664, 667x375 and some at 1024x768 and 844x390, with names of 20 letters and a title, £123,456,789, all four quarters in one hand, nothing at all, a present being chosen, a letter being read, and the table needing you. Motion was reduced; nothing in these sheets moves but the bars as they were.

In the real game, in the old frame, I played against three bots on a laptop and a phone both ways and went from everybody to the race to the landmarks. Escape closes, the focus goes back to the button, and the console is empty. `towns:table` passes, with *Visit* in the list.

Ugly but whole: on a phone on its side the open row fills the window. With the longest of everything a place card scrolls on a laptop of 768.

## Weight

| | Before | Now | Limit |
|---|---|---|---|
| All drawn over the board in a game | 118.1 KB | 128.2 | 142.2 |
| The board | 408.4 | 408.5 | 461.7 |
| The first page | 125.7 | 125.7 | 133.2 |

Some of the 10.1 KB is `Opened`, `places.ts` and the other parts of the base, which the game did not fetch until now. Whoever joins will not pay for those again. I did not weigh that part alone.

## Checks

- **`claude/table-e-clean`: every job of Check passes but `TestEveryOtherRace`** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53073809092)), with the two races of two that were known, at 80.4% and 81.1%. The games in Chromium, Firefox and WebKit, the journeys, the towns and `npm run table -- --keys` are all green there, in the old frame. Only this report came after.
- Here `npm run typecheck`, `npm test` (3,343 passed), the build, the budget and the owners pass. No Go was changed, and it was run in Check alone.
- No limit was raised and no test was skipped.

## Left

- Points 1 to 4 for the one who joins.
- Nobody has pressed a seat or the envelope in the new frame yet, as A has them.
- Nothing was seen on a real phone or with a real screen reader.
