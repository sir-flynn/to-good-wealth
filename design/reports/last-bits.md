# last-bits: two small things after the last review

Branch `claude/last-bits`, from `life/ready`. Both are done. The frontend only; the server is as it was.

## 1. Dots come back when somebody asks for them

Choosing a level in the settings, also the one that is chosen already, or Auto, forgets everything that was learnt about dots. Nothing else gives any back: where the page itself leaves Ultra after the card has given up, they stay as they are.

- `forgetDots()` in `fewerDots.ts` is the one place for it, and `chooseLevel()` in `store.ts` the only one who calls it. Whoever holds dots is told at once: the board, a place somebody is at, and the scale that Low has of its own. Each begins to look at the card again straight away, also where it had come to look only every 8 seconds.
- At a place with less movement the last picture rests on the canvas, and would have stayed soft. It is now drawn again.
- **Auto** settles for 3 seconds before it judges. It forgets what it had half measured, and the frame time that a lower level had not helped. It keeps which levels were too much, as that is not about dots, and the level it is on: chosen again, it does not jump back to where it would begin.
- Places that Auto had made plainer, since the board had let go of dots, are made rich again the next time they are made. One that is still kept from the last visit, for up to two minutes, stays plain. It does have its dots.
- **Found in the browser:** the space bar on a level that is chosen already makes no click in Chromium, so the keyboard could not ask. It can now.

## 2. The way home

It did hold up a picture, so the work is now spread. Measured in Node, each in a process of its own after the same warming up as in the page, **with the time multiplied by four**, as Node has nothing that slows a processor down. The 33 places stand on the land that stands in for them in the tests, as their true maps are not here. In ms, in one picture:

| | Before | Now, the longest picture |
| --- | --- | --- |
| `seven-wonders`, turned round, laptop / upright phone | 72 / 68 | about 3 to 4.5 |
| `seven-wonders`, as they arrived, laptop / upright phone | 34 / 27 | 4.3 / 4.5 |
| In the open (`city-farm`), as they arrived, laptop / upright phone | 24 / 19 | about 3 |
| All 33 places, two ways of standing, two screens: middle / most | 21 / 87 | 2.9 / 8.1 |

One plot alone was more than 4 ms, so using the first again was not enough. It is used again as well: nothing is plotted twice any more, not after a turn either.

- Each picture gives the work 1.5 ms, and 3 ms once somebody has stood for half a second. The camera stands still meanwhile, and that time comes off the way, of which at least half is left.
- **The way is the same**, number for number: compared with the old code at all 33 places and at a cliff, from 12 directions on two screens.
- **Not always under 4 ms:** 6 of 132 runs had a picture over it, 2 of them over 5. The longest, 8.1, did not come again in six more runs of the same (3.0 at most).
- **Standing still:** at a quarter of the speed 11 pictures in the middle and 33 at most, which is half a second at sixty a second. With a wall put up behind somebody at `seven-wonders`, so that all seven ways are tried, it is 83 to 90 pictures, about 1.5 seconds, with up to 5 to 7 ms in one. At full speed it is about a quarter of the work.
- Turning the phone in the middle of it works the way out again. Being called home or skipping the way works during it too.

## Looked at

In Chromium, drawn in software, with the built page and the real server. On the first page at Medium, with 1.5 dots a point, the board was left until it had let go of all it could, and then Medium was chosen again:

| Window | By | Dots across before | after |
| --- | --- | --- | --- |
| 1366x768 | mouse | 1366 | 2049 |
| 390x844 | touch | 390 | 585 |
| 844x390, less movement | space bar | 844 | 1266 |

The settings look as they did on all three, with nothing cut off. `world:flight` passes on the invented island at Low: two trips, and its scenes (skipping, being called home, changing the level, less movement, a phone).

## Checks

Types, build, budget and all 5006 tests of the frontend pass. Nearly every new test was seen to fail with its piece of the code taken out; the two for ending in the middle of the work, and for a phone that is turned while the way is worked out, were not. `go vet` and `go test` were not run here, as nothing in the server has changed; Check runs them. Check is green on `70dee031`, the last commit before this report: run 53177708605. Its Firefox job ran out of time at first, as fetching the browser alone took 23 of its 30 minutes, and passed when that one job was run again.

## Left

- No real graphics card and no slow machine was tried. The dots of a place somebody is at are held by tests, and were not watched in a browser.
- The true maps were not here, so the times on true ground may differ a little.
- Turning or resizing the window at a place still plots one way in that picture, as before.
