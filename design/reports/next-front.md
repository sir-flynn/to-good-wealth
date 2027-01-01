# next-front: the first page, and a first bot

Branch `claude/next-front`, from `life/next`. Both points are done. Only the frontend has changed; the server is as it was.

## 1. The bar along the bottom of the first page

**Cause.** `.edge` in `Welcome.module.css` drew the table's edge over the whole width, as in the game, but nothing lies on it there. What was left was a band, a line and a row of underlined words, with the rules in among the small print.

| Before | After |
| --- | --- |
| ![Before](next-front/first-page-before.jpg) | ![After](next-front/first-page-after.jpg) |

**Three directions**, all over the real scene:

1. **No table at all** (built, above). The bay goes on to the bottom edge. *How to play* stands beside *Watch the introduction* on the foot of the paper, each with a small drawing. Privacy, licences and map credits are on a small dark card that hangs on the lower edge, as the settings hang on the upper one.
2. **The table, with two things on it**: a booklet and a strip of film. It is the nearest to the game, but the line across the window stays, and that is what looked dated. It also sends somebody new to the far corner for what belongs beside the way in. ![The table](next-front/direction-table.jpg)
3. **All of it on the paper**, with the small print as its last line. The quietest, but the paper then ends in what matters least. ![The paper](next-front/direction-paper.jpg)

The small print has a ground of its own, and does not stand on the water, because the sky and the water change with the hour and the weather and it has to be readable in all of them.

**Also decided**

- "Free to play." has moved to the end of the words under the logo.
- *Games on this device*, for somebody who has any, stays with the small links.
- On a phone the table stays, as the papers lie on it, and the small links stand on it without underlines. On the narrowest phones the words now go under the logo, where they used to be a column of seven short lines beside it.
- *How to play* is not on the paper while a seat is being found, or after going to bed. It was in the band then. Settings still has it on small windows.

![On upright phones, before and after, at 390 and 320 wide](next-front/first-page-phones.jpg)

## 2. Somebody alone in the lobby

**Cause.** With one player the largest thing on the page was a dashed "Start the game" that could not be pressed. The way on was an underlined line of 14px in the second seat.

| Before | After |
| --- | --- |
| ![Before](next-front/alone-before.jpg) | ![After](next-front/alone-after.jpg) |

- **Where "Start the game" stands** it now says "A game takes two. Add a bot or send the link." *Add a bot* is the one solid button, with *Copy invite link* beside it. If the browser will not copy, the link is written out there.
- **The free seat is a button**, with a plus. It is filled while nobody else is there, and outlined after that. On a phone it is a row as large as those of the players.
- **It follows whoever comes and goes.** With a bot, *Start the game* is the main action and the line says "Everybody is ready."
- **Everybody else is told who they are waiting for**: "Ada starts the game once everybody is ready.", then "Waiting for Cal to be ready." and last "Waiting for Ada to start the game." They are not offered a bot, and the server would refuse one from them, as before.
- **A double press** adds one bot, and does not go on to start the game, though that button comes to the same place. A key that is held down counts once. The keyboard stays on the button as its words change, and moves to it if a friend comes while it is on the link.

![With a bot](next-front/with-a-bot.jpg)
![On upright phones: before, alone, with a bot, and as a guest](next-front/lobby-phones.jpg)
![On their side, before at the left and after at the right](next-front/on-their-side.jpg)

## Outside `src/lobby/`

`tools/names.mjs`, `tools/levels.mjs` and `tools/house/weigh.mjs` now look for the free seat, as two buttons say "Add a bot" while somebody is alone. `tools/table/moments/f.tsx` has three more moments: somebody who has played before, a lobby with one bot, and a guest who waits.

## What was checked

- In the built page with the real server: a double click, a double tap, a held key, a refused copy, a friend who comes and goes, a host who leaves, and the start.
- 14 tests are new or changed. Ten of them were run on the old code and failed there, as they should. One only holds on to what was there already ("Free to play."), and three came after the review and were not run on the old code.
- `npm run table -- --keys`: all 5,469 pictures are as they should be. Types and `npm run budget` pass. There is no lint script in `package.json`.
- All frontend tests: 5,017 of 5,018 passed here. The other, in `tripwire.test.mjs`, ran out of its 5 seconds while two suites shared the machine. It passes by itself, and in the Check.
- **Two reviews.** The engineer's found six things, all mended: two tools that would have failed, the keyboard lost when a friend joined, a double press on the seats, letters of the paper in the rules sheet, a hover that did half, and thin tests. The security one found no leak.
- **The Check**: green on `3f72adef`, the last commit before this report ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53188722863)), at the second try. At the first, every job passed but *world*: `npm run levels` saw the picture stand still for 2.3 seconds, where 2 are allowed, on a change from Medium to Low during a game. I ran that job again and changed nothing.

## What is left

- At 320 by 568, somebody who has games on the device scrolls a little to reach the last of the small links. Without any, all of it fits.
- **That change from Medium to Low is close to its limit.** At the second try it stood still for 3.0 seconds, and passed only because the limit grows with how slow the machine is. Nothing here touches it, but it may fail for the other branches too.
- `design/table/rules.md` still describes the first page with the small print along the edge.
