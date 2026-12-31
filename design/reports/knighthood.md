# knighthood: a good enough name may bring a title

Branch `claude/knighthood`, from `origin/claude/whole`.

## For the owner to know first

- **It brings no points.** With the 5 points of the task, the same games played with and without them had another winner in 4 to 7% of normal games and 5 to 12% of long ones. The task allows one in 30, so the title comes without points, and has no line in the race or the results.
- **It takes a reputation of 60, or 80 in a long game**, and not 80 in all. At 80 somebody was honoured in about 1 normal game in 100, as names seldom grow that far. From there the chance is 20% a turn, rising to 35% at 100 (15 and 30 in the task).
- Declining adds 2 to a name, as asked. A name brings points, so now and then that is worth 5, and declining is then the better move for points.

## What is done

- **The rule** (`palace.go`): two turns running with a good enough name, then a chance each turn, once in a game. Not in the last lap, while playing on, or for somebody away, in bed, resting or played for. Its dice are its own.
- **The letter** is only in `Mine`, in four tellings that take turns through a rematch. The answers are Sir, Dame, no title, or decline. It can be answered at any time by the rules, and the page offers it on each turn of theirs, before the roll. It lapses when the last question is asked.
- **The title** is part of the player's name, so it is in the list, the log, on cards and on the podium. A medal stays on their row, also for somebody who uses no title. A rematch, and a move to a newer release, begin with the name they sat down with.
- **Losing it**: under 30 the title goes and the table is told. An unanswered letter goes too, in silence.
- **The visitor** comes at the end of a turn to a name up to 10 short of the figure, once a game at most, and asks for 40% of a best payday. He has a card kind of his own (`caller`) and answers as `publicity` does. He is no part of the judging of choices. Bots always show him out.
- **The ceremony**: 4.8 seconds by the clock, a download of its own, with sounds the game had. It ends if the piece sets off, and is left out while the camera visits a dream, a town or a place. Bots accept after their roll, so that their piece stays for it.
- The help, `docs/RULES.md`, the reel's moments, the best moments, the lines ten years on and the hint know of it.

## Figures

400 games between bots for each, with 2, 3, 4, 5 and 6 players:

| | Somebody honoured | Two or more |
|---|---|---|
| Short | 1 to 4% | none |
| Normal | 30, 28, 31, 34, 37% | 2 to 5% |
| Long | 13, 14, 17, 24, 30% | up to 6% |

- The visitor calls in 37 to 51% of normal games. Nobody lost a title in any of these games: bots' names do not fall that far.
- Without points, the winner is another than with no Palace at all in 0 to 0.5% of games, from the 2 for declining.
- The points were measured in 600 games for each size, with chances of 15 to 30% and a figure of 75 in long games.
- The board's download: 461.2 KB of 461.7 KB, from 461.0 before. There is hardly any room left.

## What was looked at

In Chromium, drawn in software, with a name of 20 letters. The server was built with easier figures, so that a letter or a visitor came at once.

- **1366x768**, by keyboard: the turn, the letter, the answers, the ceremony on Low and Medium, the players' strip, the table and the podium.
- **390x844**, by touch: the same but for the podium, and the visitor.
- **844x390**, by touch, with reduced motion: the same but for the podium, and the visitor.

Mended on the way: a long name with a title was cut off in the strip, the visitor's words were partly hidden on an upright phone, his card named the dream it stood beside, the sword was too thin to see, and on a very slow machine the ceremony went on for far more than five seconds.

## Tests

`go vet`, `go test`, `npm run typecheck`, `npm test` and `npm run build` pass, with no limit moved. Check passes on `d8ba9c59`, with the simulations and the games in Chromium, Firefox and WebKit. A test plays 40 whole games with the Palace and without it, and every other card and roll is the same.

## What is left

- On an upright phone the sheet covers most of the board. On a first turn in The Good Life the piece was behind it, so the ceremony was not seen there. Moving the camera belongs to `claude/last-touches`.
- The ceremony was not seen on High or Ultra: High was too slow to draw here. Its sounds were not listened to.
- Losing a title, a table of six in the strip and the podium on a phone were not looked at in a browser. The first has tests.
