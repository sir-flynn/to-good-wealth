# level-change: no standstill when the picture changes its level

Branch `claude/level-change`, from `origin/claude/joined-2` at `527504d7`. Page only.

## For the owner to know first

**When the level changes, the old board now stays on the screen and goes on moving until the new one is ready.** The same goes for a level chosen in the settings. At the start of a game the pieces appear once they can be drawn, and nothing stops for them.

**Nobody has seen it on a real graphics card yet.** Here everything was drawn on the processor, beside an imitated slow card. Please do "What to measure" below on the laptop where it was 6 to 8 seconds.

**One job of Check is red, `simulations (every other race)`, as it is on `joined-2`.** It is the race with two players that `joined.md` describes. I did not touch it.

## What took the time

It was the shaders. From Medium to Low every one of the 22 was made again, since Low draws straight to the screen, without shadows and with fewer lamps, and each of those is part of every shader. The page's own work was about 0.1 s.

| Going from Medium to Low, on a card that takes 150 ms for each shader | Before | Now |
|---|---|---|
| Shaders made | 22 | 21 |
| Longest time without a new picture | 3.7 s | 0.3 to 0.5 s |
| Shaders asked about before they were ready, for which the page stands still | 1 | 0 |

GitHub's slower machine, which takes up to 0.8 s for a picture of Medium in a game, had 2.8 s at the longest. That is the processor drawing, and says nothing of a real card.

- **The picture was held on purpose** until all of them were there, because the old board had been taken apart already.
- **Starting a game** used 3 shaders in the very picture that asked for them. Now none.
- **The lobby** did the same with 9 to 11, mostly for the small pictures of the pieces. Nobody had listed that one. Now none.

## What is done

1. **An understudy** (`scene/change/understudy.ts`). It draws the old shapes and materials in the places of the real ones, so pieces, camera, water and sky go on. What it needs stays on the graphics card until it has ended.
2. **The next level is made ready beside it** (`preparation.ts`): three shaders at a time, then pictures and shapes, a few at once, and never more than one picture waiting on the card. The house, paving and stone are made before the scene asks for them.
3. **A gate** (`newcomers.ts`) keeps back whatever joins the board later until its shaders are there.
4. **Auto begins better.**
   - It keeps what it learnt on the device for a week: the level, the size of the window and the name of the card. The next visit begins there.
   - Where the browser can say how long the card takes (Chrome and Edge as a rule), each level is tried behind the first page. One that takes over 33 ms a picture is left at once.
   - A level that was too much is tried once more after two smooth minutes. After two failures it is left alone until the week is over. A much smaller window starts afresh. A good computer that was only busy climbs all the way back, which a test holds it to.
   - The privacy page says what is kept.
5. **`npm run levels`** counts what is made when a game begins and when the level changes. It fails when a shader is used too soon, when the old picture is not drawn while the next shaders are made, or when the picture stands still. It is in Check, in the job `world`. With the understudy taken out it fails: no picture was drawn beside the shaders, where 21 to 148 are now.

## What to measure, and how

On the laptop, plugged in, with other programs closed. Node and Go are needed, as in the README.

```sh
git fetch origin && git checkout claude/level-change
cd frontend && npm ci && npx playwright install chromium
npm run levels -- --card d3d11 --size 1920x1080 --levels medium,low,medium,high
```

`--card` is `d3d11` on Windows, `metal` on a Mac and `gl-egl` on Linux. A window opens and plays by itself for a minute or two. Leave it in front.

| Look at | Good | If not |
|---|---|---|
| "the picture stood still for" | under 250 ms, or the command fails | send the whole output |
| "the page did not answer for" | under 100 ms, or the command fails | the same |
| "ready after" | I expect 3 to 8 s from Medium to Low. This is a guess | longer does no harm, as the old board goes on |
| the line with the name of the card | the real one, not SwiftShader | the times mean nothing |

Then by eye, with the graphics on Auto:

1. In the browser's settings delete the site's data, run the game as in the README, open it and wait on the first page. If Medium is too much, it should go to Low there or soon after, without a stop.
2. Close the page and open it again. It should begin on Low. `localStorage.getItem('tgw-pace')` in the console shows what it learnt.
3. Start a game and throw the dice at once. The pieces should be there within about a second.
4. In the settings go from Low to High and back while a piece walks. It should go on walking.
5. On a good computer, see that Auto still reaches High.

## Looked at

Chromium, drawn on the processor, with a name of 20 letters.

| What | Where | How it looked |
|---|---|---|
| Medium to Low in a game | 1366x768 | Good. It took over a minute on the processor, which draws very few pictures a second of Medium there. Less is handed over since, but this size was not timed again |
| Low to Medium with less motion, by touch | 390x844 | Good |
| Low to High by touch, also with a change of mind halfway | 844x390 | Good |
| From the first page, Low to High | 640x400 | Good after mending: the lamps on the causeways grew too bright before the change |
| The graphics card given up before, at and during a change | 420x300 | Good after mending: the board was gone for good if it gave up just before |
| Auto on a laptop that calls itself integrated and is too slow, then a second visit | 640x400 | Left Medium without a stop, and began on Low the next time |

## Figures

- **The first board**, at 1440x900 on the processor, a few starts of each, in seconds:

  | | Low, before | Low, now | Medium, before | Medium, now |
  |---|---|---|---|---|
  | On the screen after | 2.5 to 2.6 | 2.8 to 3.1 | 5.2 to 5.6 | 5.2 to 5.9 |
  | The page stood still meanwhile for | 1.0 | 0.2 to 0.3 | 2.7 to 3.0 | 1.0 to 1.2 |

  So Low comes up to half a second later, for a page that answers. `npm run measure` makes more of it (2.6 s for 1.4), because it takes the moment when the first picture is asked for, and the old page stood still after that.
- **The board** is 413 KB gzipped of 461.7. The finish, the towns and the world are as they were. No limit was raised.

## Checks

On `fd5112ef`, the last commit with code, **every job of Check passes but the race above** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53102616764)), with the games in Chromium, Firefox and WebKit, the journeys and the towns. That race has 80.4 and 81.1% where 80 is the limit.

- **`browsers (chromium)` had to be run twice.** In `smoke:phones` the sheet of the stock market changed while the tool was measuring its buttons. The page was the same as in the run before, where the job passed.
- **`towns:table` failed once** in an earlier run, on a very slow machine: no town was to be seen on the phone after 4 seconds. I could not make it happen again in six runs on one core each, three of the old page and three of the new, and it has passed since. The gate does not hold the towns back.
- The new test was mended three times on the way. Twice it was right, and the page was mended. The third time it took a slow machine for a fast one. It now goes by the usual time between pictures on that machine.

Here the types, `npm test` (3,230 passed), the build and the budget pass. `npm run stage` fails here on `joined-2` as well, with the same figures, in the browser of this machine, and passes in Check. No Go was changed, so the Go tests were left to Check.

No test was skipped or weakened.

## Left

- The measuring above, above all.
- While the next level is made ready, what is new on the board, such as another dream or a mark on a space, may come a few seconds late.
- Firefox and Safari do not all say when a shader is ready or how long the card takes. There one shader at a time is waited for, and Auto goes by the time between pictures, as before.
- Going into Ultra, one task of 2.8 s was seen on the processor. The page's own part is at most 0.1 s, and the rest is drawing. Worth a look on a strong card: `--levels high,ultra,high`.
