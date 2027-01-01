# News that is read is gone, and the post is easy to find

Branch `claude/next-news`, from `origin/life/next`. Nothing on the server was changed. Pictures are in `next-news/`: those before and after come from different games.

## 1. "New report"

**Cause.** Opening the folder was noticed, and for all three companies at once. Three other things kept the news alive:

- What had been read was kept only in the page, so every reload brought it all back.
- The marks beside the companies stayed for as long as the folder was open, also beside the one whose page was being read.
- What else the folder says (that there is a market, that a company went bust) stayed on the thing, and the first of them also in the count of "Read the news", because nothing told the news that the folder had been open.

One more thing looks like a slip that stays and is not: the server publishes a report every round, so a new one is there on nearly every turn.

**Now.** What has been read is kept in the browser, by game and by seat (`logic/slips/read.ts`). It outlasts a reload, a lost line and a closed tab. A rematch keeps its code but draws other towns, and that number tells the two games apart, so its reports begin unread.

- Opening the folder takes away the slip, the square and the mark in the bank book for all companies.
- Inside, the mark goes from a company as soon as its page is open, and stays beside the others until theirs are or the folder is closed.
- More than one is said as "3 new reports". The name of the company is in what a screen reader says. The slip has no room for it, and the folder opens at it.
- A phone had no visible mark on the tabs of the companies. It has the square there now, in place of the words on the page that is being read.

![Before](next-news/before-shares.jpg)
![After](next-news/after-shares.jpg)

## 2. "Read the news"

**Cause.** Nothing remembered that it had been read. It stood there until the roll.

**Now.** Closing the sheet takes away the button and the slips that it repeats. The count is of exactly what is inside. A new piece brings the button back with that piece alone. The keyboard goes to the move, as the button it came from has gone.

- News is of its turn: the same words on a later turn are new, because it has happened again.
- Advice, a case that goes on and a company that has ended are remembered for as long as they hold, so they do not come back each turn.
- "Tax due next payday" was called news. It is something due, so it is now only on the bank book.
- Letters, questions and decisions stay where they were.

![Unread](next-news/after-news-unread.jpg)
![Read](next-news/after-news-read.jpg)

## 3. The post

**Cause.** On a wide window the tabs lay on the table itself, in two pale colours, over whatever was there. The bank book, the plate and the shares had the same fault.

**Now.** The cover of a sheet goes on under its tabs and its way out, so nothing shows through. The page that is open is paper and joined to its tab; any other is plum, as it has always been on a phone. All sheets with tabs at the side have this.

The post says "Your post" on its cover. "Your letters" says how many are unread, in words with the square, and so does each letter in the list. A letter has been read once it lay open: in the post, from its slip by the dice, or as a card on the table.

The sheet is as high as what there is to read, up to where it ended before. On an upright phone it grows from the foot. A phone on its side has too little height for that, and keeps the full sheet.

![Before](next-news/before-post.jpg)
![After, at the start](next-news/after-post-early.jpg)
![After, with letters](next-news/after-unread-letters.jpg)
![After, on a phone](next-news/after-phone.jpg)

## 4. The envelope

With something unread the outline becomes a white paper envelope with the number on sun-orange. It does not move. A phone has one button for the corner, which carries the number, and the line for the post inside says "1 new". The number counts unread letters, and a question or an offer that waits for an answer. To know it, the page asks for a player's own letters when one comes, and not only when the post is opened. While a piece moves the number and the list wait, so that they do not give away the dice.

![The corner](next-news/after-envelope.jpg)

## Checked

- Played in the built page with the real server, without a graphics card, on Low: reading, reloading, closing the tab and coming back, and the keyboard. The sheets were looked at on 1368x912, 1920x1080, 390x844, 320x568 and 844x390. A rematch is covered by a test and was not played.
- `ui/table/newsIsRead.test.tsx` has 14 tests, over the whole table. They use new code, so they cannot run on the old one; there the faults were seen in the game.
- `npm run table` now also fails when a tab has the table behind it. On the old code that check fails.
- Check is green on the last commit with code, run 53191540721: types, all frontend tests, the budget, `npm run table -- --keys`, the games in three browsers, `go vet` and `go test`. The WebKit job needed a second try: in the first, a player on a phone could not fetch a part of the towns, which this work does not touch. The cause was not looked into further. There is no lint script in the frontend, so none was run.
- Reviewed once by an engineer and once by an auditor. Fixed: a cover under place cards, letters with the same words, a letter read on a page that was not open, repeated news that was swallowed, advice that came back, a letter that grew, and a letter that showed before the piece had landed.

## Left

- The browser keeps short marks of what was read, with the kind of news and without its words. Somebody at the same browser could work out which of the game's fixed texts it was. The same browser also holds the key to the seat, so this was left.
- If the clock rolls while the news is open, that news counts as unread.
- "The table" is at the very limit of its size, 142.2 of 142.2 KB. Whatever is joined next will need more room or less code.
- `InvestorReports`, `CompanyReport`, `Choice`, `pages`, `useUnread`, `Book`, `Opened`, `Layout`, `BeforeRoll`, `useTell`, `LetterSlip` and the tools of `npm run table` were not named in the task, and were changed as little as it allowed.
- At 320x568 the slips by the dice are 29 px high where two letters and news come together. That was so before, and is not of this task.
