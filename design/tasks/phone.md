# phone: the whole game on a phone, kept level with the desktop

Branch `claude/phone`, from `origin/life/empire`. Page only. Others are changing `ui/players/PlayerChip`, `TurnButton`, the opening page and the help (`claude/first-game`), the results (`claude/decision-page`) and the scene (the board, towns and globe): report what is wrong there and leave those files alone.

1. Play a whole game on emulated phones, by touch, from the welcome page to the podium and the rematch: an iPhone in WebKit and an Android phone in Chromium, upright and on their side (390x844, 360x740, 844x390, and a short 390x664 as with the browser's bars showing). Include everything of the next stage: quarters, landmarks, works on property, shares bought in somebody else's turn, the last money, votes, a pause, coming back after the screen was locked, and one game with six people and long names.
2. At each step ask: can everything be reached and read, is anything covered or cut off, does a sheet hide what the question is about, are the buttons at least 44 px, does typing a number zoom the page or bring up the wrong keyboard, does anything need a mouse or hovering, do the safe areas round a notch hold, does the page scroll when a sheet should.
3. Whatever the desktop can do, a phone can do as well. List the features side by side in the report, with what is missing on the phone and how you mended it.
4. Mend what you find, and add tests: the whole game on a phone should be part of the browsers' check, without making it more than a few minutes longer.
5. Measure how heavy the page is on a phone: what it downloads, its memory, and the quality that it chooses by itself.

Say in the report what only a real phone can prove.
