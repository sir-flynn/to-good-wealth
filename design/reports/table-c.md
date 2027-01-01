# table-c: the passport, and the picture of the dream

**Join `claude/table-c-clean`, not `claude/table-c`.** The files are the same. The first commit of `claude/table-c` held a corner drawn with a CSS shape whose name the guard of the maps takes for the outline of a place, and the guard looks at every commit. Nothing was ever a map. The shape is gone, the guard is as it was, and history is not rewritten here, so the job `frontend` of Check stays red on `claude/table-c` for that alone.

## Done

**The passport** (`ui/passport`), on paper in maroon covers:
- The stamps with their frames and marks, the count, and an empty frame for each one to go. Up to six stand two abreast as drawn, more stand three abreast and go on over the right page.
- *Where you live*: the hotel, what a month costs, how it goes, the days in Britain, and **Check out**. Until now that was only to be had before a roll, after a first month. Out of turn the button stays, and says when it opens. After a stay, what it came to and its lesson.
- No stamps: *No stamps yet*, without a nought.

**The picture** (`ui/dream/DreamOpened.tsx`): the picture whole, the name and place, the price, today's price if that is lower, its worth, what it brings, the money and stamps as two bars, how far it is and how it is bought, *See your dream*, and a place for `SeeWhere`. Once it is theirs: a brass corner, the paydays since, what it did and what is to come.

`'Your dream': 'dream'` is in `MOVED`. In the old frame the balance sheet keeps its tab, and nothing there opens the picture yet.

## Beside the drawings

`B-Passport` at 1366x768: covers, pages, type and button stand as drawn, looked at side by side. What differs:
- The stamps in a row are more nearly of one width, as their names are not known beforehand.
- The fold is a line of 1px, not 2.
- Empty frames get lower when the hotel has much to say, or when there are more than six.
- The things still lie behind the sheet. That is the table's, and so A's.

**Nobody has drawn the picture opened, nor the passport on a phone.** I made them after `B-Lobby`, `B-BookPhone`, `B-BookSide` and `B-MoneyNarrow`: a band in the colour of the cover along the top, or a column at the left on its side. The owner has not seen them.
- *See your dream* is outlined, where the rules name it as the first thing: the dice behind it have the one solid button.
- "The price in the real world" is the game's own line, *Worth £8m in this game*, as in the lobby. It says nothing about a real place.
- The rules want "Yours since round 40". The page knows only paydays, as the plan says.

## For whoever joins

1. **`Opened` has three faults that B, D, E and F will meet too.** I may not change it, so `Cover.module.css` mends them for these two sheets:
   - On phones it stands at the top of the window, over the players, and not at its place: it sets `bottom` and leaves the browser's own `top: 0`. It wants `top: auto`.
   - On a laptop what is in it is 38px shorter than its place: `.sheet` inherits the browser's `max-height` for a dialog.
   - The button at the right of the sheet, as drawn, is not there: `data-tabs` has no styles.
   - Not mended, and not seen on a phone: on its side with a notch, a sheet begins at the edge of the window while its width is that between the safe edges.
2. **`ui/passport/Cover.tsx`** dresses `Opened` from within, with `:has()`. When `Opened` can take a cover and a place for its button, most of that file can go. The others may have made their own.
3. **`OwnPlaces`** gives a sheet its place by the window while there is no table. It does nothing under `OnTable`, and goes with the old frame.
4. `DreamPage` is for the old balance sheet alone, and goes with it. `DreamWay` is used here. `DreamButton`, `GoodLifeProgress`, `DreamLifeNews`, `HotelNews` and `FromNowOn` are still used by the old frame and the turn.
5. Somebody who waits is told of at the foot of these sheets on a phone, as the rules have it, and not on their roof.

## Looked at

`npm run table -- --keys`: 17 moments of this piece at 13 sizes, 221 pictures, no fault, and none in the 364 of the whole. They have none, some, eleven and all of twelve stamps, twenty stamps, the longest names of places there are, a hotel with all it can say, another's turn, somebody waiting, the longest name of a dream, £123,456,789 and no dream at all. Nothing in either sheet moves, so less motion is the same. I looked at the four main sizes and at most of the others by eye, with the question marks open.

- **Twelve stamps fit without a scroll on a laptop, also at 1366x650.** On phones they scroll: at 390x844 all twelve are in view and what comes after is not; at 390x664 nine are; on its side three to six.
- At 960x560 little of a page shows at once.
- Tooltips near the foot of a low phone have to be scrolled to.

A whole game against a bot was played in the old frame in Chromium on a laptop and a phone both ways, with the new passport opened by keyboard, closed with Escape and the focus given back.

**Not tried:** the picture in a real game, as nothing opens it before A is in; *Check out* pressed against the real server from here (it sends what the old button sends); a real phone; a real screen reader.

## Weight

All that is drawn over the board: 118.1 KB before, 127.0 now, of 142.2. Of those 8.9 KB some 2.8 are `Opened` and `places`, which nothing used before and which are shared by all pieces, so this piece is about 6.1 KB. The board and the first page are as they were.

## Checks

- **`claude/table-c-clean`, at `3f311cf5`: every job of Check passes but the race that is known to be red** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53073807615)): `TestEveryOtherRace` for two without the running start, normal at 81.1% and short at 80.4%, as in the report on the base. The games in Chromium, Firefox and WebKit are in it. Only this report came after.
- `claude/table-c`, at `1c80957d`: the same race, and `frontend` for the reason at the top ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53073809807)).
- Here the types, `npm test` (3,351 passed), the build, the budget, `npm run table` and the owners of files pass. `go test` was left to Check.
- The browser here was the one already installed, a little older than the one the project names.

No test was weakened or skipped and no limit was raised. The server was not touched.

## Left

- The equestrian estate promises "one chance in four of a rosette" (`dreams.json`), while the game gives one in five and says so under *What is to come* (`dream_life.json`). Both now stand on one sheet. I left it, as the rules of the server are not this wave's.
- The slips at the top of an opened thing are H's.
- A hobby, a contract abroad and *Put it right* share one mark, the globe: a stamp does not say which it is.
