# table-a: the frame

Branch `claude/table-a`, from `claude/table` at `9d88c6a0`. The laptop's part alone is `claude/table-a-laptop`. **Everything is behind a switch**: `?frame=table` in the address, which the browser then remembers, and `?frame=old` to go back. Nobody else sees a change, and the old frame is still there.

## Done

- **The table on all three sizes**, with the game's own parts of today on it. A whole game can be played on each.
- **The move** is the dice on their block, a card dealt to this player, or a small card about somebody else. `ui/table/lay.ts` says which. `ActionPanel` is now a thin shell: what it did is in `useMove` and `MoveParts`, which both frames and the reel share.
- **What there is to read before a roll** stands on a dusk card by the dice, until H makes slips of it. The nine lines that stood beside the money are on it, and why the cash changed is on the bank book. `nothingLost.test.tsx` finds each of them at all three sizes.
- **Everything round the board has a place**: the whole bay as a square at the foot of the board with *Your town* and the first hint beside it, headlines under the corner, the race behind the flag, what has happened behind the envelope.
- **The bay, a dream or a town** puts the dice away and has one strip on the edge of the table, with the way back. With a card out on a laptop or a phone on its side, the card stays and the way back is beside it.
- **On an upright phone** a card can be put away. It comes back for the next moment, a question to the table or the last 20 seconds. The small cards can be put away too.
- **The camera** is told every edge. `framing.test.ts` holds the space in play to what is left of the board, wherever that is 60 or more.
- **Place cards, things and the flag stand still while a piece moves**, so points, prices and the flag give nothing away. A test says so.

## What differs from the drawings, and why

- **The card by the dice** is in no drawing. It goes when H is in.
- **The flag and the corner have a dusk ground.** In the drawings they lie on plum. The real sky is too pale for them at some hours, and on a phone the board runs on behind them.
- ***Finish early*** is on the card by the dice and not under the flag: as drawn it is too low for a thumb.
- **Under 1280 wide and on phones one button** opens a small sheet with *What has happened*, *How to play*, the sound and *Settings*. The drawings have all of that in the settings themselves, which are F's.
- **The flag on an upright phone is a button of 44**, which reaches 8px over the last place card. Otherwise nothing there would lead to the race.
- **A name of 20 letters with a title** breaks inside a word on a laptop under 1280.

## What was looked at

- `npm run frame -- --keys`: 22 states at 13 sizes, 286 pictures, no fault, and every control reached with Tab. `npm run table -- --keys` is clean as well. I compared the main states with B-Turn, B-Deal, B-Others, B-Bay, B-PhoneTurn, B-GrindPhone, B-PhoneDeal, B-FoldedPhone, B-TurnSide, B-PhoneSide and B-DealNarrow.
- Real games with the 3D board, drawn in software, at 1366x768, 390x844, 390x664 and 844x390.
- **Poor but whole:** at 390x664 the card by the dice shows three to six lines and the rest is scrolled to, and somebody else's card shows little more than its title and price. At 667 wide *Bartholomew* breaks in two, as in the base. At 320 wide it is cramped.

## For whoever joins

1. **`npm run frame` is a tool of its own, and should not stay one.** My states draw the whole game, which asks for `virtual:world-there`, and `tools/table.mjs` has no plugin for that. That file is the base's, so I left it. Give its `build` the `world()` plugin of `tools/world/plugin.mjs`, move `tools/frame/moments.tsx` to `tools/table/moments/a.tsx`, and take away `tools/frame*`, its line in `package.json` and its step in Check. F may meet the same as soon as a moment of theirs draws the settings.
2. **A place card opens `table` for now**, whoever was pressed. `Seats` already passes the player: `openSeat` in `Layout.tsx` is the one line to change once E has the opened card.
3. **The envelope opens `table`**, which has the log. Once E has both tabs in `letters`, change that in `Corner.tsx`. Letters are reached through the bank book until then.
4. **The small sheet in the corner** goes when F's settings have help, sound and the post: `All` in `Corner.tsx`.
5. **Forms on paper** would stand inside the dusk card today. Before wave 2, `MoveCard` has to leave its dusk out for them, and take the emblem off `least`. I did not build it, as nothing uses it yet.
6. **A tip's *No more tips*** is lower than a thumb, in the old frame too. `MoveCard.module.css` makes room for it by the name of its class, until H changes `Tip.module.css`.
7. **Check** has a new job, `frame`: `npm run frame -- --keys` and the three games in the new frame, in Chromium. It is apart because both frames together take longer than the 30 minutes that the browsers have. Its pictures are in `pictures-frame`. It goes with the old frame.
8. `tools/names.mjs` has the names of the new frame at its end, used with `SMOKE_FRAME=table`. When the old frame goes they replace those above.
9. `Hud` gives every sheet the size of the window in both frames, so `Opened` stands right in the old one too. It does not count the notch of a phone.

## Weight

| | Base | Now | Limit |
|---|---|---|---|
| The table | 118.1 KB | 135.4 | 142.2 |
| The board | 408.4 | 408.4 | 461.7 |
| The first page | 125.7 | 125.8 | 133.2 |

**B to G have 6.8 KB left between them while both frames are there.** Much of the 17.3 KB is the base's own parts, which nothing used before. The old frame gives some back when it goes.

## For the owner to decide

- **On a phone with a card out only the bank book and one more thing are in reach**, as the rules say. So shares cannot be sold to pay for the deal on the card, which the old frame allows. A way from the bank book to the market would do.

## Checks

- **Check on the last commit with code, `9433df0f`: every job passes but one** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53083778059)). Red is `TestEveryOtherRace` alone, for two players without the running start, 80.4% and 81.1%, as in the base.
- The old frame passes its games in Chromium, Firefox and WebKit, and the new one passes all three in Chromium.
- The journeys (`world:journeys`) pass in the new frame, tried here. Both towns were gone to in it, on a laptop and a phone, with a copy of `towns:table` that is not in the branch.
- Two faults found on the way and mended: a pause asked on a small phone left too little of somebody else's card, and `botGame.mjs` pressed *Carry on* once too few when a bot had won its dream in the first round.
- The owners pass for A. No test was weakened or skipped and no limit was raised.

## Left

- Turning it on for everybody and taking the old frame away, when the pieces are joined.
- Nothing was seen on a real phone or with a real screen reader. Firefox and WebKit have played only the old frame, as Check plays the new one in Chromium.
- `npm run measure` was not run: no speeds are claimed.
