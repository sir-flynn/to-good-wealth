# level-change: no standstill when the picture changes its level

Branch `claude/level-change`, from `origin/claude/joined-2` at `527504d7`. Page only.

## For the owner to know first

**When the level changes, the old board now stays on the screen and goes on moving until the new one is ready.** The same goes for a level chosen in the settings. At the start of a game the pieces appear once they can be drawn, and nothing stops for them.

**On a real graphics card it still stood still for 4 to 5 seconds at first. That is mended on the branch `life/level`:** see "On a real graphics card" below. What comes before and after that section was written when everything was drawn on the processor, beside an imitated slow card.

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

## On a real graphics card

Intel Iris Plus, a laptop with 8 GB, Edge through Direct3D 11, 1920x1080. Each figure is the longest time without a new picture, then the longest time the page did not answer, in milliseconds. "Now" is six runs of the built page.

| | Before (two runs) | Now | Aim |
|---|---|---|---|
| Into the lobby | 331 / 325, 461 / 256 | 131 to 233 / 0 to 81 | 250 / 100 |
| Medium to Low | 4996 / 4953, 3747 / 3723 | 117 to 222 / 0 to 66, once 127 | 250 / 100 |
| Low to Medium | 104 / under 50, 70 / 64 | 74 to 192 / 51 to 72, once 143 | 250 / 100 |
| Medium to High | 4966 / 4868, 5128 / 5094 | 209, 215, 297, 298, 325, 350 / 0 to 69 | 250 / 100 |
| A game begins | | 210 to 432 / 64 to 239 | none set |

**Two more runs are left out of "Now", as the laptop was hot and busy.** Its processor ran at about 64% of its usual speed just after them. They had up to 411 ms to Low, 1040 to Medium, 463 to High and 358 in the lobby, and the page did not answer for up to 368.

### What it was

1. **The page asked after shaders that were still being made** (`meetShaders.ts`). Several things prepare shaders at once, and each of them went through everybody's. The question stops the page until the card is done: the 4 to 5 seconds. Now each shader is asked only once it says that it is ready.
2. **Shaders were deleted half made** (`deleteLinked.ts`). Whoever changed the level again within a few seconds dropped the finer globe of the last one. The browser then waited for its shaders, and showed nothing for 2.6 to 4.8 seconds although the page itself went on. It was in every run of the built page that changed the level again so soon, seven out of seven, going from Low to Medium. They are deleted once they are finished now. Same laptop, runs in turn: 4275, 3958 and 2572 without this, 90, 1040 and 496 with it, the last two being the hot runs above.
3. **Pictures piled up** (`oneAtATime` in `backlog.ts`). The browser stood still for up to 465 ms until it could show the next. One waits at a time now, from the press until two seconds after the change.
4. **Smaller ones:** the sound device was opened in the page's own time (190 to 270 ms in the lobby); the picker asked the card for many things in one go; the house was built in one piece; all shaders were asked for together and left the processor nothing for the picture; and a picture that was late made the board rest as long again.

No setting of any level was changed. Low, Medium and High were looked at beside the old page, once each at the start of a game, and look the same. The weather and the pieces differ from game to game, so they were not compared dot for dot.

### What is left

- **Into High, up to 350 ms.** In the runs that were looked into, the longest waits came just after High had appeared, and High itself takes this card 190 to 400 ms for each picture at this size. That is the card drawing, and only less to draw would make it shorter. Auto does not stay on a level that slow.
- **Now and then one shader takes the card about 400 ms when it is first drawn with.** It was seen in 3 of about 15 runs, to Low or to Medium, with the page and the browser both idle meanwhile. I take it to be the driver finishing the shader, which a page can neither see nor hurry, but that is a guess.
- **The page's own silence** is over 100 ms now and then, as the two single figures in the table show.
- **The start of a game** still goes over both limits at times. It was not part of this, and `npm run levels` names it.

So the command below can still fail on this laptop, mostly for High.

## What to measure, and how

On the laptop, plugged in, with other programs closed. Node and Go are needed, as in the README.

```sh
git fetch origin && git checkout claude/level-change
cd frontend && npm ci && npx playwright install chromium
npm run levels -- --card d3d11 --size 1920x1080 --levels medium,low,medium,high
```

`--browser msedge` or `chrome` uses a browser that is installed instead. `--slow 50` names every call to the card that took 50 ms or more, and who made it. Let no tracing run beside it: that changes the times, and hid the second cause at first.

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

- The measuring above on other cards, above all.
- While the next level is made ready, what is new on the board, such as another dream or a mark on a space, may come a few seconds late.
- Firefox and Safari do not all say when a shader is ready or how long the card takes. There one shader at a time is waited for, and Auto goes by the time between pictures, as before.
- Going into Ultra, one task of 2.8 s was seen on the processor. The page's own part is at most 0.1 s, and the rest is drawing. Worth a look on a strong card: `--levels high,ultra,high`.
