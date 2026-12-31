# giving: a speech when somebody gives

Branch `claude/giving`, from `origin/life/empire`. Page only.

## What is done

- Each time a player says yes to a giving space in The Good Life, the whole table sees a small round stage come up out of the water beside the space, with a lit microphone. A muted horn says a few phrases, then there is applause and the stage goes down again. It comes for bots and people who are away too, and whether or not the gift brings a stamp.
- A larger gift has a longer speech: two phrases below £100,000, one more each time it doubles, and six from £800,000. The show lasts 5 to 9 seconds. The rings of light, the sparks and the applause grow with it.
- The first gift stamps the passport as before. The stage waits until the stamp has landed, and looks nothing like it.
- It never holds up a move: nothing waits for it, and the next player's roll goes on beside it. It stops for a bell, an escape, a dream, a gift to the whole table and the end of the game. A second speech takes the stage from the first.
- With reduced motion the stage simply stands there, lit, for as long as the speech is heard.
- The horn is made by `audio/speech.py`, as five short files listed in `audio/spec.json`. `LICENSE-ASSETS.md` now says that these did not come from ElevenLabs.
- The stage moves under the lease that all shows share, and has a test of its own in `whoMoves.test.ts`.

Giving in The Grind looks and sounds as it did, since the task speaks of The Good Life. Presents between players have no speech either, as they are not made at a space.

## What was looked at

In Chromium, drawn in software, with a long name, by putting a gift into the state of a real game on the page:

- **1366x768**, both giving spaces: clear at the front, with the microphone beside the piece. At the back the stage stands behind the piece, and the microphone shows above it. Low, Medium and High.
- **390x844**, both spaces: the far space is close under the panel at the top, and a stage of full size lost its microphone behind it. Seen from high above, that one is now smaller and nearer. It is small on a phone when the whole board shows.
- **844x390**, both spaces: clear at the front, small at the back.
- **Reduced motion** at all three sizes: the stage stands still.
- Somebody else's roll 1.4 seconds after a gift: the speech was heard to its end beside the dice.

Mended on the way: the light was so strong that it hid the stage, the microphone was too small, and the applause could hardly be seen.

The show adds nothing to press or to read, so the keyboard has nothing new to reach.

## Figures

- Code that comes with the board: 446.75 KB before and 449.04 KB after, gzipped, measured with `tools/budget.mjs` from `life/world`. This branch has no such check of its own. The limit there is 461.7 KB for the board, and the world needs part of that.
- Sound: 77 KB in five files, fetched when first heard.
- The stage: at most 800 triangles, 400 on Low, in one draw.
- 365 gifts offered to bots in 60 games: 3 of two phrases, 34 of three, 152 of four, 155 of five and 21 of six.

## Tests

`npm run typecheck`, `npm test` (1,459 tests) and `npm run build` pass here. Check passes on `25518a0`, with the backend, the simulations and the games in Chromium, Firefox and WebKit. The browser games were not played here, as the Playwright of this project does not fit the browser installed here.

The first Check failed on `TestTheLastQuestionWaitsForEverybodyAndForNobodyTooLong`, which minded who sat where and failed about half the time on the code this branch began from. `life/empire` had mended it in `21c3202`, so the latest of that branch is joined here.

## What is left

- Nobody has listened to it. There is no sound here, so the horn was judged only by its spectrum. Its tune, tone and loudness want a pair of ears; all of them are in `audio/speech.py`.
- With reduced motion the speech comes from the audio director, which drops what is left of it at the next roll. After a bot's gift that can leave a phrase or two.
- The show was not looked at on Ultra or on a real phone.
