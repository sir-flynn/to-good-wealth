# idle-and-empty: what was done

Branch `claude/idle-and-empty`, from `origin/life/empire`. All three parts are done.

## 1. Somebody who sits still

- Somebody connected whose clock runs out in two turns in a row is played for at the pace of somebody away (`room/still.go`). The state says so (`still` on the player), the log says it once, and everybody sees "Gone quiet" and "Playing for them until they are back".
- Their first press gives them their full time back, from that moment. Any press counts, on anything on the page: it sends a new message, `here`. A move that the server refuses because it came too late counts too.
- They are then told what was done for them, by the note that already did this for a lost connection. While they are played for, their tax and VAT are settled as they are for somebody away, or the quicker pace would only bring them fines.

Choices that the task left open:

- **Any press starts the count again**, even one in a turn in which the clock also ran out. Somebody who rolls and then lets every card run out is there, and is not played for.
- **Turns are the table's**: letting the clock run out on a card in somebody else's turn counts as well.
- **Only while somebody else is moving.** Alone with bots, or once everybody has gone quiet, everybody keeps their full time. Otherwise a table that had gone to make tea would come back to a finished game.
- **A page that connects again by itself is not a press.**

A lost connection still has its 2 minutes 30 seconds, even for somebody who was being played for. Bed, pauses and votes work as before: somebody quiet is still asked, and so can still hold up a pause for its minute. There are room tests for each, and for leaving, bots, playing on after the end and a rematch.

## 2. Landing again on a reserved dream

It now brings a letter, or else what any other dream space brings somebody with affairs, which is sometimes a big deal. The old card is kept for somebody with neither.

In 400 bot games at each size, the empty card came up 0.13 times a game with two players and 0.23 with four. Now it never did: about half were letters.

The balance has not moved by more than luck. `TestBotGamesAreBalanced` and `TestANormalRace` pass at 2, 3, 4 and 6 players, on the same seeds before and after:

| | Before | After |
|---|---|---|
| Median rounds, 2, 3, 4 and 6 players | 55, 51, 50, 47 | the same |
| First to a dream wins the race, 2, 4 and 6 players | 60.9, 45.5, 43.2% | 61.3, 46.0, 43.1% |
| Whoever reaches the flag wins, 2, 3 and 6 players | 83.0, 74.2, 74.7% | 83.5, 73.9, 74.4% |
| Best against worst dream, 6 players | 1.62 times | 1.59 times |

The figures of the race that were outside their targets before still are, within the limits the test allows them. The one exception is the last line above, now just inside its target of 1.6.

## 3. Keeping or selling fame

`TestNoLastChoiceIsAlwaysRight` now compares them at half an hour and an hour too, over 12,000 games for each figure. The largest gap allowed is 8 points. **No sums were changed.**

| Fame lasted | Players | Kept | Sold | Given away | Gap |
|---|---|---|---|---|---|
| Half an hour | 2 | 49.5% | 48.1% | | 1.4 |
| Half an hour | 4 | 24.0% | 22.8% | | 1.2 |
| An hour | 2 | 50.2% | 49.2% | | 1.0 |
| An hour | 4 | 25.3% | 23.0% | | 2.3 |
| For good | 2 | 53.1% | 50.2% | 53.3% | 3.1 |
| For good | 4 | 27.9% | 24.7% | 28.5% | 3.8 |

Keeping it was ahead of selling it every time, though never by much.

## What was looked at

Two people with long names in Chromium, drawn in software with reduced motion, against a copy of the server with short clocks, at 1366x768, 390x844 and 844x390. Looked at: the quiet player's roll, a card of theirs, the other player's view, and the note once they are back. Nothing stuck out sideways and the console was clean. Tab alone brought the player back, and so did one press on "Roll the die", which also rolled. On a phone on its side the note took too much of the panel, so its button now stands beside the words.

## Also mended

`TestTheLastQuestionWaitsForEverybodyAndForNobodyTooLong` failed 26 times in 60 on `life/empire`: it expected people in the order they joined, and seats are shuffled. It now checks who is waited for in any order.

## What is left

- `docs/RULES.md` says that giving fame away wins 6 games in 100 more than selling it with four players. It is now nearer 4, and with two players 3 where it says "about as often". I left that line alone.
- The new pages were looked at by eye in Chromium only. Check plays its usual games in Firefox and WebKit, but nobody goes quiet in them.
