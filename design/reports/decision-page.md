# decision-page: how well somebody chose, on the page

Branch `claude/decision-page`, from `life/empire`, with the finished `claude/decision-judge` and the latest `life/empire` joined. Nothing of the server was changed here, so this branch holds both halves.

## What is done
- **The end page** (`src/ui/over/HowYouChose.tsx`): the score out of 100 and how many choices it comes from, the sentence about luck and the clues spotted. The best and worst choices are under a heading that opens. It comes after the two questions, so that these stay where they were, and never during the finale. With too few choices it says so.
- **Showing it**: a button sends `showChoosing`, and says first that only the score is shared and that it cannot be taken back. It is there only with a score, and with another person at the table. Scores that were shown are listed for everybody, also from somebody who has left since. Nobody is told who did not.
- **Past games** (`src/choosing`): one entry a game in the browser, the last 50, by the random id of the report. It is kept as soon as the result is fixed, so leaving during the finale loses nothing. Kept are the day, length, place, score, number judged, and stake and loss for each kind.
- **The welcome screen** has "Past games" once there are any, with a table and a way to delete them all, which asks first.
- **"You are choosing better."** compares the last ten games that have a score with the ten before, each ten added up as if it were one game, from 10 points on. It never says worse.
- **The help** has a topic, and **the privacy page** says what is kept, that it can be deleted, and who is sent the score.
- `npm run smoke:bots` now also sees that the report is on the end page and that one game was kept.

## What was looked at
In Chromium, drawn in software, at 1366x768, 390x844 and 844x390, with reduced motion:
- A finished game of four with names of 20 characters and the made-up report, over a stand-in for the socket: the end page, the lists, showing the score, the welcome screen, 24 past games, deleting them, and the privacy page. Opening, showing, deleting and closing were done with the keyboard, and the focus stays where it should.
- A whole short game against a bot on the real server, with the judge, at each of the three sizes. These short games had no choices to judge, so a real score was not seen on a screen, only the made-up one.

Mended on the way: a score of 100 broke in two beside a long name, the links on the welcome screen wrapped once there were four, and the ring of the focus touched the word below it.

## Tests
`go vet ./...`, `go test ./...`, `npm run typecheck`, `npm test` and `npm run build` pass, and every job of Check passed on a84d9d2, the last commit with any code in it. Only this report came after it.

An earlier run of Check, on da28f11, failed in two jobs:
- `backend`: a test of the last question took for granted who sits where, and failed about half the time. `life/empire` had mended it since (21c3202), and it passed 60 times in a row once that was joined.
- `browsers (chromium)`: on the laptop the sound did not start in time in the lobby, before anything of this task is on the page. It passed in the next run, and I did not look for the cause.

## What is left
- The help and the privacy page speak of the score whether or not the judge is on. If `judging` is ever switched off, take out the topic "How well you chose" in `help/content.ts` and the two passages in `PrivacyPage.tsx`. The rest disappears by itself.
- If somebody deletes their past games while another tab still shows the end of one, and then reloads that tab, that one game is kept again. Stopping that would mean remembering what was deleted.
