# knighthood-letter: who writes, and what it sounds like

Branch `claude/knighthood-letter`, from `origin/claude/knighthood`.

## For the owner to know first

- **Six sounds are to be made.** They are in `audio/spec.json` with their prompts: `sting-honour` (12 seconds of music), `sting-honour-lost`, `honour-letter`, `honour-draw`, `honour-touch` (two takes) and `honour-applause`. Until then the sounds named in `frontend/src/audio/standIns.ts` are played for them. A cue's own files take over as soon as `scripts/sync_audio.sh` has listed them.
- The task has the sword as one sound. It is two, the drawing and the touch, so that each touch falls with the one on the board.
- What the code called the Palace is now called honours: `honours.go`, `honours.json`, `mine.honours`, `answerHonour` and `ui/honours`. A branch made from `claude/knighthood` has to follow.

## What is done

- **The letter** comes from the Cabinet Office, in confidence, and asks whether they would be content for their name to go forward to the King. It has plain type on white paper and no crest. The four tellings, the replies, the log, the help, the rules, the visitor's line in the help, the podium and the medal's words follow it. The Palace is named only after the list is out: for its ceremony, and in one line ten years on. The visitor's own cards never named the Palace. The reel shows none of it, so `moments.json` has not changed.
- **Declining brings nothing at all.** A test sees that the whole table's state is the same before and after.
- **The sounds** are wired to the times of the ceremony. With reduced motion the sword is still, and is not heard. Losing a title is heard too, but not before the results have told of it.
- **The sheet on an upright phone folds** for the ceremony and comes back by itself. It stays for anybody the table is waiting for, unless the ceremony is their own, and for a question to the table. "Show the move" brings it back at once. The camera's code was not touched.

## Figures

400 games between bots for each length, with 2, 3, 4, 5 and 6 players. Somebody is honoured in 30, 28, 31, 34 and 37% of normal games, 13, 14, 17, 24 and 30% of long ones and 1 to 4% of short ones, as before. The winner is never another than without honours, in any of the 6,000 games. It was up to 0.5% with the 2 for declining. The measuring test now fails if it ever is.

The board's download is 461.3 KB of 461.7 KB, from 461.2.

## What was looked at

In Chromium, drawn in software on Low, with names of 20 letters. The server was a copy with a way to bring on a letter, a loss and the end at once, and is not in the branch.

- **1366x768**, the letter, accepting and declining by keyboard, and with reduced motion a table of six, losing a title and the podium.
- **390x844**, the letter and the ceremony, a player's own and a bot's, with movement. The letter was answered by touch and by keyboard. With reduced motion, six in the list, losing a title and the podium.
- **844x390**, with reduced motion: the letter, the ceremony, six in the list, losing a title and the podium.

Mended on the way:

- Somebody who had lost their title was still being congratulated on it, and on a phone was not told. They now read of it at once, and at the start of their next turn.
- With six at the table, long names with a title were cut off in the strip. They are whole now, though the longest break inside a word.
- On an upright phone the money in the list of players ran over the edge beside a long name with a title.
- "Decline" was half hidden below the letter on an upright phone. All four answers show at once.

The podium was right on all three.

## Tests

`go vet ./...`, `go test ./...`, `npm run typecheck`, `npm test`, `npm run build` and the budget pass, with no limit moved. Check passes on `012d4421`, with the simulations and the games in Chromium, Firefox and WebKit.

## What is left

- Nobody has listened to the sounds that stand in. That they are asked for, and when, was seen.
- The ceremony was not seen on High or Ultra.
- When somebody else loses their title, a phone plays the low turn, and their name and medal change, but the words are only in the log.
- Names without a title are still cut short in the strip, as they were before.
