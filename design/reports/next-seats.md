# How everybody is doing, and where the ways to look are

Branch `claude/next-seats`, from `life/next`. Both points are done. The pictures are in `next-seats/`: those of the game are of real games against bots on the real server, and `three-places.jpg` and `cards-and-what-they-hold.jpg` are of made-up tables.

## For you to decide

**Everybody's expenses are now on the table in pounds.** The task asks for both figures, so they are there, exactly as the server sends them and never the private ones. Two things follow, which the security review found:

- Until now the page gave a percentage for the others. Somebody who remembers "£500 of £2,000" and then reads "£500 of £2,100" can guess at a new loan or an insurance, which `docs/RULES.md` keeps to its own player. The sum was always sent, and the rules say that sums are there for all to see, but also that the page points none of it out. It now does.
- From 90% the server sends the others more expenses than there are, so that unpaid VAT does not show. The card then says "£1,305 of £1,450" although £1,450 is not what they spend. The end of their bar stays open, and a screen reader hears "90% of the way or more". Whoever remembers the expenses from before can still see through it.

If that is too much, the mend is small: a percentage in place of the sums for the others, in `Seat.tsx` and `PlayerRow.tsx`. The bars can stay as they are.

## 1. Passive income of everybody

**Cause.** The second line of a place card was the name of the ring for everybody in The Grind. How near they are was only on the card that opens, as a percentage.

**Now.** Each card has the two figures and a bar, all bars in one line and as long as each other, so that they can be compared. Outside The Grind it is points towards the flag, "55 of 80". See `laptop-before.jpg`, `laptop-after.jpg` and `cards-and-what-they-hold.jpg`.

- **Long sums** are shortened only when they do not fit: "£1.23m of £1.37m". On a card of a small laptop the "of" becomes a stroke first: "£820 / £2,050".
- **Minus** leaves the bar empty. Your own passive income above your expenses fills it.
- **Away** has a line of its own under the figures, like "Your turn". It used to take their place.
- **Stamps** of somebody in The Grind give way when long sums need the room. The card that opens has them.
- **An upright phone** has a bar for everybody, points for those outside The Grind and a percentage for yourself. **On its side** everybody has a percentage or points beside the bar. Both sums are on the list that opens.
- **The bar** moves for 0.6 seconds when a figure changes, and not at all with less movement.

On an upright phone the flag lay over the end of the last card, which would have cut that bar short. Your own card there is 8 narrower for it.

## 2. The ways to look

**Cause.** The buttons stood in a line at the foot of the board, whose place was worked out from the card, the small card and the headlines. So they moved whenever one of those came. The way back was somewhere else again, on the strip.

**Now.** One control has the board, the whole bay and your town, marks where the camera is, and says why a way is closed. At somebody else's town or a dream it says on a laptop what is in view; on a phone the strip does. The strip keeps its words and has no way back of its own any more.

**Where, and why.** I tried three places on a laptop, in `three-places.jpg`:

| Place | What happened |
| --- | --- |
| Below the corner at the top right | A tall card begins at 92 on a 768 high window, and so do the small card and the headlines at 98. The control lay over the title of the card. |
| On the front edge of the table | The things fill it from end to end. It lay over the bank book. |
| **Under the mark at the top left** | No card, slip or headline ever comes there. Chosen. |

It hangs from the edge with the mark, as the place cards do beside it. On a phone it is a part of the corner: *Look* opens the other two, and turns into *Back* while the camera is away. Its place is the same with and without a card, which a test holds for nine sizes.

On a small upright phone with a long card nothing is left of the board. Then the same button says *Board* and puts the card away, as there was no room for two.

**The keyboard** does what it did: it goes to the way back when the camera leaves, and to the move when it returns. Escape closes the ways on a phone.

## Changed outside my own files

The control would otherwise have met them: the headlines, notices, postcard and offers keep clear of it, and the names in the bay too. The help, `docs/DESIGN.md`, `design/table/rules.md`, the list of owners and the town tools follow the new names. `BayButton` is gone.

## Checked

- Three rounds of pictures in the real game, at 1368x912, 1366x768, 1366x650, 1920x1080, 960x560, 390x844, 320x568 and 844x390, on Low without a graphics card.
- New tests failed on the old code first, apart from those added after the reviews. Types and all frontend tests pass, and so do `npm run budget`, the movements, `towns:table`, `smoke` and `smoke:phones`.
- `npm run table -- --keys`: no fault in any picture at its own sizes and 1368x912. After that full run a few small things changed, and only the moments they touch were drawn again.
- Nothing in the server changed, so its tests ran only in Check.
- **Check is green** on `2e88d6d7`, the last commit with code (run 53196237777). Earlier runs found two faults of mine, both mended: the tool for the towns pressed *Look* once too often, and the table was 0.1 KB over what it may weigh.
- **Reviews**, one as an engineer and one as a security auditor. The first found that a phone no longer said when a town could not be fetched, that a card could not be put away there without a picture, and five smaller faults. Those seven are mended. It also asked for a test that the control meets nothing, which the tests of places and of the small card already hold, and for the old names to go: `design/table/plan.md` still has them, as a record of how the table was built. The second is at the top.

## Left

- **The table weighs 141.9 KB of the 142.2 it may**, 1.6 KB more than before. Whoever joins the jobs of this round will have to make room or move the limit.
- **320x568** had 86 faults in the table tool before this and has fewer than 60 now. That size is not in the tool's own list. Nearly all are in cards that are not mine. Mine to name: with headlines and news at once, "Read the news" is still too low there for a thumb.
- **At 960x560** "of £2,050 expenses" on the keys runs over its edge. It did before, and the keys belong to somebody else.
- **On an upright phone** *Look* lies over the far corner of the board when the board is drawn wider than the window. Nothing at the top of that window is free of it.
- I have not tried a real phone, a real graphics card or a real screen reader.
