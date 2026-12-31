# sound-start: report

Branch `claude/sound-start`, from `life/game`. Only `src/audio`, `tools/botGame.mjs` and their tests have changed.

## What it was

**The game was not listening yet when the first press came.** What turned the sound on was part of `AudioDirector`, which comes in a file of its own after the first page, with three.js behind it. "Create a game" works before that file has arrived. A press in between began the game, but no sound desk was ever built, and nothing made up for it until the next press.

So the context was not stuck: there was none. The old check could not tell the two apart. The sound card and the first `resume()` on `pointerdown` had nothing to do with it, and the page was neither hidden nor unpressed.

How sure this is: the fault was caught once in WebKit on the upright phone with the old code, with no desk on the page. With a press as soon as the button is there, or with that file held back, the old code fails every time in Chromium. The four failures in Check kept no record of the desk, so for them the cause is concluded from this, not seen. They also came more often, 3 times in some 45 runs on that screen, and why is not known.

**A second fault, found on the way.** If the browser's own sound process does not answer for about ten seconds, Chromium first says `running`, then reports an error and suspends the context. The game never asked again. This was made to happen by freezing that process. It was not seen in Check.

## Could a player meet it?

**Yes, the first one easily**, on any phone or computer: somebody quick, or on a slow line, who presses before the file is there. They would hear nothing at all, no music, background or clicks, until they next pressed or tapped anything. Then the sound would start.

The second needs a very busy computer, and is rare. The game would go silent some ten seconds after the first press, until the next one.

## The cure

- `src/audio/listen.ts` listens from the moment the page starts, before any button is there. The engine was in the first file already, so that file hardly grows. The privacy page stays silent, as before.
- If the browser refuses the sound or suspends it by itself, the engine asks again after a second, without another press. It leaves a hidden tab alone.
- `npm run smoke:bots` now begins on each screen with an early press while that file is held back, so the fault can no longer pass by luck. It also wants the clock of the sound to move, since Chromium says `running` too soon.
- When the sound does not start, the error tells the state, each `resume()` with its event and its outcome, whether the page counts as pressed and whether it was hidden.
- `SMOKE_STARTS=200 npm run smoke:bots` plays no game and only repeats the early press.

## Figures

| | Starts | With sound |
| --- | --- | --- |
| Chromium, new code | 210 | 210 |
| Firefox, new code | 210 | 210 |
| WebKit, new code | 210 | 210 |
| Chromium, old code, the same step | 6 | 0 |
| Chromium, new code with the listening taken out | 2 | 0 |

The 630 are from one run of Check (the second attempt at bbba98a), 70 on each of the three screens, four side by side. Before that, the old way of pressing, after the board had appeared, missed the sound once in 370 starts on the upright phone in WebKit through the proxy that the check uses, and never in over a thousand without it.

With the sound process frozen for 23 seconds, the old game stayed silent for good, and the new one started about a second after the browser had given up.

## Tests

`npm run typecheck`, `npm test` (1,517), `npm run build` and `go vet ./...` pass here. Check passes in every job on 2c0690a, the last commit before this report, with whole games on all three screens in all three browsers (run 53054612867). `go test` was left to Check, as the server has not changed.

New tests: each kind of press is heard before anything else has loaded, a hidden tab goes quiet and comes back, the privacy page stays silent, and a device that is refused or given up starts again without a press. The two about the device fail on the old engine.

## Looked at

The welcome page and the lobby in Chromium drawn in software, at 1366x768, 390x844 and 844x390. Nothing on the screen has changed.

## Left

- **No real iPhone or Mac was tried.** WebKit here is the engine of Safari on Linux, and Safari's own rules about sound are stricter. The desk is now built during the press itself, which is what Safari asks for, but it is worth one try on a phone: open the page, press "Create a game" at once and listen.
- In WebKit a page now and then does not finish loading within a minute, 4 times in about 3,000 starts, all with the old code. That has nothing to do with sound, and its cause was not looked for.
- The branch has several commits "for one trial", which made Check repeat this step. Nothing of them is left in the files.
