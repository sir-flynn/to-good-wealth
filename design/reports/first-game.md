# first-game: report

Branch `claude/first-game`, from `life/empire`. Page only: no rule, dice or message of the server has changed.

## Done

1. **Whose turn it is.** The whole chip is filled: lamplight for your own turn, which also hangs lower than the rest, and pale lilac for anybody else's. The dark text on them has a contrast of 8.9 and 8.5 to 1. A mark and the words "Your turn" or "Their turn" say the same without the colour. The phone's button does likewise, and a long name now gives way before "'s turn". The chip drops in as the turn passes, and stays still if either the system or our own setting asks for less motion.
2. **A guided first game** (`ui/guide`). Each tip comes once on a device:
   - three steps on the page that opens the game, and where the help is;
   - on the first deal, which button takes it, that leaving it is fine and that a lower offer can be made;
   - the first time a price is out of reach and somebody would lend the rest, which button borrows it and what that costs each month. This comes first if both fall on one card.

   "No more tips" stands on every one, and Settings has a switch, which begins them again when it is turned back on. They are kept in the browser under `tgw-tips`, and the privacy page says so. No tip covers a button or has to be answered. The reel shows none.
3. **The dream.** The goals of the help say that it is bought at its own space, and that landing there early reserves it. In The Good Life the money panel, the balance sheet and the money button on phones always say how many spaces ahead it is.
4. **Rates.** Under Interest rates a table sets the bank's rate, what the lender adds and what you pay side by side, for the mortgage and the bank loan, and for a fixed deal while there is one to take or you have one. Every loan has its rate on its own line under You owe. The help has a topic on it.
5. **Looking around.** The help has a topic on turning, zooming and the globe. The same hint stands by the board in the first five rounds of a first game, until the board has been turned or zoomed, or the hint closed. A tap on a space does not count.
6. **Results.** Each player's story names the public figure they became, and why, in the ending and in the final standings.

## Looked at

In Chromium drawn in software, at 1366x768, 390x844 and 844x390, with names of 20 letters, up to six players, reduced motion on and off, and the keyboard. States were put on the page by changing what the server sent.

Mended on the way: advice on borrowing was out of sight below the other tip on short screens, the dream's line took two rows on an upright phone, turning tips off by keyboard lost the player's place, and the hint for the board could not be dismissed by turning it once tips had been turned on again.

`npm run smoke` and `npm run smoke:bots` pass here in Chromium.

Check passes on 5e48c43, the last commit before this report, in every job (run 53007407911). An earlier run failed twice outside this task. A test of the last question depended on who sat where, which `life/empire` had mended meanwhile and which has been joined in. And WebKit once gave up waiting for the sound to start in the lobby on the upright phone. That did not happen again, and nothing here touches sound, but its cause was not looked for.

## Left

- Somebody who has left the table before the results are read keeps the name of their figure, but not the reason, which goes with the player and not with the score. Sending it with the score would be a change to the server.
- What the Ministry charges on tax paid over time is set on the day and is not sent, so that line says "the bank's rate plus 4% a year" rather than a figure.
- On a phone on its side the dream's distance takes two short rows, and a first deal with its tip has to be scrolled to read what it pays.
- Whoever has played before this release will see each tip once too, since nothing in their browser says that they have played.
