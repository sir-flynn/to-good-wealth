# table-g: the end

**Join `claude/table-g-clean`, not `claude/table-g`.** They have the same files. The first commit of `claude/table-g` had a small triangle in CSS, `polygon(…)`, which the guard of the maps takes for the outline of a place. It was no map. The triangle is drawn another way now, but the guard looks at every commit and history is not rewritten, so that branch would turn `claude/table` red. The guard was not touched. Whoever draws a shape in CSS: use a gradient.

## Done

- **Every page of the finale** is one paper: the last day, a last case, the count, the quarters, what was kept quiet, whoever had to go, and each place. Points count up on the place cards together with the paper, and the cards show no figure before the count. *Next* turns a page at once, also while it still adds up. Arrows, Escape, going back and skipping are as they were.
- **The podium** is stone steps with the place cards on them. A place card that stands there leaves its outline in the row at the top of a laptop.
- **The results** are as in B-Results: the steps and a small picture of the dream at the left, the paper at the right, or one above the other on an upright phone. A row opens to the points as one bar and the best moments, and *The whole story* to the rest.
- **How well you chose and the two questions** lie behind one line at the foot of the list.
- **Play again, carry on, leave**: one solid button at most. It is *Play again together* for whoever may start a game, and else *Carry on living*. While others still watch, *Play again together* stays in its place with a dashed edge.
- **`EncoreBar`** is a slip of paper, which reads well on the old dusk panel too.
- **The camera** keeps the winner's dream above and round the steps.
- One mend: a part of the points that only took away, such as a bad name where nobody had a good one, was left out of the count. It is counted now.

## What differs from the drawing

- **Names**: rows say *Maximilian (you)* and *(bot)*, where the drawing has *You*. Three tests ask for that, and it was so before.
- **The whole story** is not drawn. It holds what the old rows had and the drawing leaves out: what did most, their part in the landmarks, ten years on, and the rounds of the best moments.
- Under the list stand secrets that came out, the Plain Bill, and the words of the dream, as today. They are scrolled to.
- **Phones** had no drawing. The steps are low there and this player's row starts closed, so that the list is in view.
- Bars share one scale, the winner's. Comebacks and *Built for everybody* are not in the drawing, and have maroon and brass.
- The pennant no longer waves for ever, as nothing may move on a loop.

## For the one who joins

- **E**: `Podium` and `FinalStandings` keep the props that `RaceDialog` gives them. The list brings its own paper.
- **E and M**: the end now opens *Around the table* from the place cards and the envelope. That sheet still has *Pause the game* and says *Your turn* there, which mean nothing once a game is over. Not mine to change.
- **A**: on phones `placesFor` makes the first seat the wide one, whoever sits in it. I put this player first there; else *You* is cut to *Y…*.
- **O**: `over/WinScreen.module.css` is left only for `reel/Ending.tsx`. It can go with the old look of the reel.
- `tools/table.mjs` cannot build anything that brings the settings, as they bring the world. So `WinScreen` hands the corner to `Results` and `Finale`, and the moments have a stand-in.
- Outside my files: a line for `EncoreBar.*` in `owners.mjs`, and two in `private.test.tsx`.

## Looked at

- `npm run table -- end --keys`: 30 moments at 13 sizes, 390 pictures, no fault. They are in Check's artifact `pictures-chromium`. Among them: names of 20 letters, two players, a shared win, a winner who has left, a vote, nobody known.
- At 1366x768 I set the results beside B-Results by eye: the steps, cards, paper and buttons stand where they are drawn. `drawn.mjs` is not mine, so the tool does not hold them to it.
- In real games with the 3D board: laptop, upright and on its side; the sheets from the end, with the focus coming back; carrying on. That found a fault which the pictures without a board could not: a very large clipped area left the upper half of the board unpainted on a phone. Mended.
- **Ugly but whole**: at 667x375 the podium shortens names (*Cle…*), and the totals under the quarters are scrolled to, though the place cards show them. At 320x640 a vote leaves little of the list.
- Not seen on a real phone or with a real screen reader.

## Weight

All drawn over the board: 118.1 KB before, **126.3** now, of 142.2. Part of that is `Seat`, `places` and other parts of the base, which the game had not used until now and which count once for all pieces. The first page is unchanged at 125.7, the board 408.5.

## Checks

- **[Check](https://github.com/sir-flynn/to-good-wealth/actions/runs/53075351439) on `claude/table-g-clean` at `fefbf43d`**: every job passed but two, with the games in Chromium, Firefox and WebKit. Only this report came after.
  - `TestEveryOtherRace`, the two races of two that are known to be red.
  - `world`: `towns:table` saw no town of one's own. It is the fault that `table-base` reports, in a step that never gets to the end of a game, and it passed when tried here on the same files. I have not proved that it is only the slow machine. Both jobs were started again; that run says how it went.
- Here the types, all tests, the build, the budget, the owners, the guard, `go vet`, `smoke` and `smoke:phones` pass. `go test` was left to Check, as nothing of the server changed.
- No test was weakened or skipped and no limit was raised.

## Left

- Movement and sound are P's. What moves here is `transform` and `opacity`, but for two fades of colour.
- The table's `cover` is not used at the end: the camera goes by `insets/over.ts`.
