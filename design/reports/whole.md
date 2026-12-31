# whole: the game and the world in one

Branch `claude/whole`, from `origin/life/game` at `3e4782d`. All six pieces are in, and `life/game` again as it stood at the end. Nothing had to be left out.

## What was joined

| Piece | At | Joined in |
|---|---|---|
| `claude/board-mend` | `17164f4` | `74d4ed6` |
| `claude/towns-mend` | `f402060` | `2ecb02a` |
| `claude/towns-on-board-mend` | `eb66943` | `27eeb2e` |
| `claude/town-changes-mend` | `ff61051` | the same: the towns' branch had already joined its last commit, so it has no merge of its own |
| `claude/phone` | `f8eb27c` | `f3f797d` |
| `claude/journeys-mend` | `0bed6b6` | `b613ed1` |
| `life/game` again | `40768a5`, `3fcc54d` | `3999a20`, `88b4e04` |

`life/world-towns` was not in the list. By the report on the journeys it has three commits more, up to `31755ba`, which are **not** here.

## Conflicts that were more than words

- **The hand on the picture** (`CameraRig.tsx`): the game counts that somebody has turned the board, so that the hint can go. The board gives the hand the camera and ends a wide view. One press now does both.
- **`check.yml`:** the world's `game` job and the game's `browsers` job both played `npm run smoke`. It is played once in each browser, by `browsers`. What is left of the other job is called `world`: the stage, the maps, the journeys and the towns in three engines.
- **`smoke.mjs`** is the game's, with the world's watch over what is fetched. That watch is in `player.mjs`, and tells maps from the towns' code. WebKit never says that it draws without a graphics card, so it does fetch the towns, and only there may it.
- **The phone's layouts:** two different things were called `asked` in the layout for a phone on its side. The sheet folds for the wide view, for a journey and by hand, and the new taller sheet for figures folds with them.
- **How a town is drawn.** With the journeys came a newer drawing: first how far away everything is, then the paint on what is in front. The towns on the board had meanwhile learnt to lower a block, and are handed over in small parts. Now both calls get a corner's place from the same words, lowered blocks included, and the towns on the board are drawn in two calls as well (`inTwoCalls` in `draw/handOver.ts`).
- **Ground plans.** The newer drawing asks how many plans a game began with. The server keeps no such number, so the worker passes none, which means the first two of each kind, as before. **Before `DEALT` is ever raised, the server has to keep it.**
- **Secrets.** `TestNothingSentGivesASecretAway` failed at once, as it should: the game had a new field in `Mine`, how well somebody chose. It is in the test now, with a result on the table so that there is something to give away. The page's test has the three new ones too.
- `moments.json`, `visitsGame.json` and `botGame.json` were written again by their tools.

## Faults that only the joining showed

1. **Upright phone:** the hint of a first game and the lines about contracts push "See the whole bay" down, and it lay over the space in play. "Your town" lay over the button that closes the hint. The page now measures the lines, and the camera, that button and the offer of a journey all go by it (`useLines`).
2. **Phone on its side, and a laptop with a long card:** "Your town" and "Back to the board" lay over the edge of the wider column, and over "Roll the dice". They go by the column's real width now.
3. **On its side beside a long card** the last letter of "Your turn" was cut off.
4. **A journey and a visit to a town** wait for one another until the camera is really home, not only until the visit is over. Their buttons have places of their own, and at a town there is only the way back. Tested.
5. **The help** knew nothing of the towns or the wide view.
6. `letGo.test.mjs` failed once on GitHub: it gave the collector of garbage one turn. It has up to twenty now, and still has to see everything gone.

## What was looked at

Chromium only, drawn in software, with names of 20 letters. The real server, with a start that gives everybody money, so that much happens in a short game; the page's player and a friend were moved by a script, beside a bot. Neither the script nor that start is in the repository.

| What | Where | How it looked |
|---|---|---|
| Whole games: a dream, a hotel offered, parts of landmarks and one finished, gifts, a vote, the last lap, the last money, the podium, the results, a rematch | 1366x768, 390x844, 844x390, Low | Good after the mending above |
| One of them | 1366x768, Medium | Good. The speech at a gift stands clear of the causeways |
| The same with less motion | 844x390, 390x844, Low | Good. "See what has changed" offers to go |
| Towns, maps and a journey on one board: the offer, a town, the wide view, the way out, my turn coming round while away, home | all three, Low, on the invented land | Good, and nothing covers anything |
| A town drawn in one call and in two, with a block up and with it lowered | 900x560, Medium | The same picture: 13 and 6 dots differ of 504,000 |
| Two people on phones, by touch (`smoke:phones`) | as that tool has it | Passes |

The console had nothing in any of them, nor had the server's log.

**Not looked at by eye:** a finished stay in a hotel (one was offered, and moving in was seen only in the news), High and Ultra, the pictures from Firefox and WebKit, and the finale page by page.

**The board can be empty for a moment.** In one early game on a laptop, with three browsers at work, two pictures showed only the background where the board should be. The report on the towns saw the same twice. The likeliest cause is that the canvas is wiped whenever its size changes, as when a slow machine is given fewer dots, and stays empty until the next picture, which takes seconds here. I could not bring it about again and **did not prove it**. On a graphics card it would be one picture long. It is worth watching for.

## Figures

- **Download**, gzipped: the board 461.0 KB of 461.7, the towns 87.0 of 90, the world 82.2 of 120. No limit was raised. **The board has 0.7 KB left**, so the next thing that comes with it has to push something out.
- **Memory of the page's code** after each of three games in a row, with garbage collected: 17.6, 18.8 and 19.4 MB on the laptop, 17.9, 18.8 and 19.5 on the phone. It still grows a little, by 3 or 4 listeners a game. I did not look for what keeps them.
- **The towns keep the page busy** for at most 17.7 ms at a time, in one run on Medium with other browsers at work. 8 are allowed. Nearly all of it was three.js making a shader ready. The report on the towns had up to 11.1.

## Checks

**Every job of Check passes** on `88b4e04`, the last commit with code in it (run 53030908836): the backend, all four parts of the simulations, the page, the three browsers with `smoke`, `smoke:bots` and
`smoke:phones`, the world with the journeys, and the rest. Here `go vet`, `npm run typecheck`, `npm test` (2,968 passed, none skipped), the build, the budget and the guard pass too. On the very last commit only the parts of the
Go tests that `life/game` had touched were run here, and all of them by Check. No test was weakened or skipped and no limit raised.

**`world:journeys` failed once on GitHub**, on `b613ed1`: a journey had not begun by itself within the five minutes that the test gives it. It passed on `88b4e04`, which differs from that only by what came from `life/game`, so nothing was
mended in between. It took 13 minutes there, against 7 and a half on `claude/journeys-mend` alone, and the whole job may take 20. Here both take equally long, also on a machine kept busy on purpose, and all nine parts pass. So it is
probably the slower machine, but I did not find what it is that takes longer there. It may fail again for the same reason.

## Left

- Find out why the journeys take so much longer on GitHub, or give them a job of their own.
- The three later commits of `life/world-towns`.
- What the reports of the pieces list as left, most of which still holds.

## Still to be seen on a real graphics card, with the real maps

- That it is smooth: the first flight to a dream, to a town and through the globe, on High and Ultra.
- The towns in two calls. It halved their cost on the one laptop where it was measured, but there the towns stood by themselves.
- A building going up, and the light over it. Drawn in software each picture is too slow to judge it.
- The way to a real place, its credits at their full length, and the memory with real maps after three games.
- Whether the board ever blinks out as the number of dots changes.
- Safari on a real phone, with sound.
