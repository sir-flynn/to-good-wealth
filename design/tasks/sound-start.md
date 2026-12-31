# sound-start: now and then the sound does not start

Branch `claude/sound-start`, from `origin/life/game`. Keep to `src/audio`, `tools/botGame.mjs` and their tests.

In the browsers' check, "Gave up waiting for the sound to start" has come three times today on three commits that have nothing to do with sound: twice in WebKit on the upright phone, which taps, and once in Chromium on the laptop, which uses the keyboard. One press is made on the welcome page, "Create a game", and half a minute later the AudioContext is still not running. The next run passes. `gh run list` and the runs' logs have them (53010800927 is one).

1. **Find out what it is.** Have the failure say what state the context is in, how often `resume()` was called, on which event, whether it was refused or is still waiting, whether the browser counts the page as pressed, and whether the page was hidden. Then make it happen: many short runs of only this step, side by side, on a machine as busy as that one, in both browsers. Think of the first `resume()` being asked for on `pointerdown`, before a touch counts as a press; of the page moving from the welcome screen to the lobby in the same moment; of a context being built while the machine is busy; and of a machine with no sound card.
2. **Say plainly whether a player could meet it**, on a real phone or computer, and what they would hear or not hear.
3. **Cure the cause.** If a player can meet it, the game must get its sound without another press wherever the browser allows. If it is only the machine without a sound card, cure the test so that it still fails when the game's own unlocking is broken. Prove that by breaking it. Do not simply wait longer, try again or leave the step out.
4. Run the step at least 200 times in each of the three browsers with no failure, and give the figures.
