# The whole game on a phone

On `claude/phone`, from `life/empire` at `21c3202`. Only the page, its tools and the check have changed: no rules, no balance, no server.

## How it was looked at

- **A real game by touch**: `npm run smoke:phones` plays two people with names of twenty letters and four bots, one phone upright (390x664, then turned round, then 360x740) and one on its side (844x390). First page, invitation, lobby, dreams, a pause, a locked phone, a turn of the screen, work on a business, shares bought in somebody else's turn, every card that comes, the last money, the last day, the podium, a rematch and a vote to finish early.
- **A game of full length**: one person against a bot, 390x844, 60 rounds from the first page to the podium.
- **405 moments by replay**: bots played 60 games, and one of each kind of moment (every kind of card, mine or somebody else's, with the longest words) was shown to the page at 390x844, 360x740, 390x664 and 844x390. A script measured every button, what covers it, words that are cut off, and the space round a notch. The sheets and their tabs, landmarks, works, a sale, a court case, letters, a pause, a vote and the last day were opened the same way. The script was for this look only and is not in the repository.
- By eye: a good part of the pictures from all of these, and four cards at 1366x768.

Chromium here, drawn in software. WebKit was not to be had on this machine, so there it was tried only by Check: `smoke:phones` passes in it, with the measuring of buttons, but **nobody has looked at its pictures**. They are kept for three days as `pictures-webkit` in each run.

## What was wrong, and is mended

| Where | What | Now |
|---|---|---|
| Shares on a card, every phone | How many to buy was below the fold or half under the buttons, with empty board above it. On a laptop of 1366x768 too | In view, with nothing to scroll |
| Deals, a business that may grow, offers from strangers | On its side a phone showed one line of figures, or none | A wider column on its side, a taller sheet upright |
| Start of a turn with several things to settle, upright | The list was cut short | The taller sheet |
| Balance sheet, on its side | Its left edge ran under the notch | Clear of it |
| A court case and other sheets with three answers, on their side | The answers stood in columns a word or two wide and hid what the case was about | A wider sheet, with the case above them |
| The choice of a dream, on its side | "Pick one for me" was off the screen, and no scrolling reached it | Under the name of the dream; the story scrolls |
| A pause or a vote to finish early, on its side | The question left nothing of the move below it | A wider column |
| A lost connection while a sheet is open | The words were half under the sheet | Said on the sheet as well |
| Whose turn it is, beside a long card on its side | 30px wide | 44px |
| "Check first", "Have it surveyed", the tab "Cash", earlier reports, the name of a dream | 34 to 41px one way, and the question mark below a survey took some of its button too | 44px |

Nothing zoomed the page, and every number brings up the keyboard for numbers. The page behind never scrolled when a sheet should have.

## Side by side with the desktop

| On the desktop | On a phone |
|---|---|
| Everybody's points and the flag | The line under the top bar |
| Everybody's money, stamps and dream | Tap whose turn it is |
| What has happened | The same sheet |
| Money, loans, pension, cover, works, sales | Tap the cash |
| Stock market, passport | The bar with the cash |
| Reputation, court, partner, letters | Tabs and a button on the balance sheet |
| Landmarks | Before a roll when there is money for one, and always from the race |
| Quarters, the wide world, contracts abroad | The race, and lines under it. Those two lines give way to a long card on a short phone or on its side |
| Name of the music, next track | Top of Settings |
| Name of a space under the mouse, explanations | A tap |
| Notes on a car, a hobby, tax and turnover beside the money | At the start of a turn |
| A reminder of tax that the Ministry does not know about | **Was missing.** Now at the start of a turn |

## The check

`npm run smoke:phones` runs for all three browsers. It added 3 minutes 12 seconds in Chromium and about a minute and a half in Firefox and in WebKit. `tools/touch.mjs` fails it when anything to press cannot be reached or is under 44px. It allows two things: links within a sentence, and the question marks beside figures, which have to be 24px.

In its first runs Firefox and WebKit ignored a press on a sheet. The test had pressed a tenth of a second after the sheet opened, and the page takes a press that soon (under 0.45 seconds) for the second half of a double tap. Pressed once after that, both answer in about 50 ms.

A landmark is not bought in it: in the shortened game a part costs four paydays of £10m. Landmarks were looked at by replay.

## How heavy it is

Android phone and iPhone sizes in Chromium. Downloads are counted as Brotli, which CloudFront sends.

| | Sent | JavaScript's memory |
|---|---|---|
| First page, with the board | 0.88 MB | 9 MB |
| Lobby | 0.68 MB more, nearly all of it sound | 12 MB |
| Six at the table | 0.58 MB more, mostly sound | 14 MB |

These are the first nine seconds of each. More music is fetched as it plays, and a dream when it is looked at.

| Level, six at the table | Memory of the page | Of the process that draws |
|---|---|---|
| Low | 215 MB | 105 MB |
| Medium | 291 MB | 312 MB |
| High | 295 MB | 406 MB |

Drawn on the processor, so these compare the levels and are not what a phone would use. Auto chose Low here, as it should without a graphics card. By its rules a phone starts at Medium, or at Low with a weak graphics chip, two cores or 2 GB, and may climb to High, never to Ultra by itself.

## Left for others

- **Results** (`claude/decision-page`): on the pages of the last day the word "bot" breaks in two beside a long name. On its side, these pages run under the notch at the right, the podium shows only its top, and "Carry on living" is squeezed to three lines. At 360px "Skip to the results" drops to a line of its own.
- **`TurnButton`** (`claude/first-game`): a name of twenty letters is cut to about nine on a phone of 360px, because the small bars beside it keep their width.

## Not mended

- The question marks beside figures reach 44px across but 26 to 33px down, as the lines stand closer than that. A miss explains the next line instead. More room would make every card longer.
- Long cards still scroll: about a third of all moments by more than 150px. The buttons stay in view, and the words fade where there is more.

## What only a real phone can prove

- That it is smooth, and how hot it gets and how long the battery lasts.
- What Safari does with the memory of a page after a while in the background, and with a line cut by the phone itself. Here the page was only told that it was hidden.
- The keyboard over a bottom sheet, and the bars of the browser coming and going.
- The real notch and home bar. Their sizes were set by hand, in Chromium only.
- Sound after a lock or a call, and with the switch for silence on.
- A thumb, in the sun, on a bus.
