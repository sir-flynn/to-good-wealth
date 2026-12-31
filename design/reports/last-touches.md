# last-touches: what was asked for and waited for the board and the towns

Branch `claude/last-touches`, from `origin/claude/whole` at `c976b08`. Page only. All seven points are done.

## What is done

1. **The camera follows a piece** (`camera/follow.ts`). In a laptop's window it comes closer once the dice have settled, goes round the board with the piece, stays 0.6 s where it lands and eases back in 1.5 s, or sooner if the next dice are thrown. It asks the director for this at the lowest rank, so a visit, a journey, a dream or the wide view takes the camera at once.
   - Once the player has turned or zoomed the view, no piece is followed until they press "See the whole bay" and come back, or look at something. A press that turns nothing, as on a space to read its name, only ends the piece that is on its way.
   - A hand that takes hold beside a piece keeps its angle, and the camera goes back to the usual distance.
   - Reduced motion, phones and tablets are as they were.
2. **Looking closely.** A press on a dream or the house goes there, and another press, or "Back to the board" where "See the whole bay" stands, comes back. It stays while others throw and walk, and ends when the player's own piece sets off, it becomes their turn or their answer is wanted. A card about somebody else's dream waits until they have finished looking. Aqualot can be pressed where she lies when she is in play. The button for a dream has the dream's icon.
3. **The lobby.** "Look closely" beside the name of the dream folds the panels away. A hand, two fingers, the arrow keys, + and − turn and zoom it. "Back to your choices" and Escape bring the panels back, with the keyboard where it was. "See the real place" flies there and comes home to the same dream. It is there only when that place is in the build, so nobody sees it until maps are published.
4. **The small sculpture** stands on the outer edge beside whoever is on the space, when it is pointed at and while the card of somebody who has landed there is up. It is painted with the shader of the house, so no new one is made at a landing.
5. **Phones.** "bot" stays whole. The last pages keep clear of the notch. On its side the steps of the podium are lower and the panel of the results is wider, so that all three steps are in view and "Carry on living" stands in one line with the other two buttons. At 360 px all three buttons of the last day stand in one row. A long name takes two lines on `TurnButton`, and the small bars make way for it.
6. **The story of a card** that a short screen leaves out opens from "The story" beside the title. That goes for every card that loses its story there, not only deals, and for shares on low laptop windows.
7. **`DreamLifeNews`** keeps its words and has no `aria-pressed`. The test now asks for that.

## Looked at

Chromium only, drawn in software, on Low, with names of 20 letters and an invented server. The script is not in the repository.

| What | Where | How it looked |
|---|---|---|
| A piece followed from the dice to its card and back | 1366x768 | Good. The name over the globe hung at the edge while the globe was out of view, and is now hidden for that moment |
| The house and a dream, others walking meanwhile, my turn coming | 390x844, 844x390 | Good |
| The same by the mouse, with the names that come up | 1366x768 | Good. The name of the house lay under the menu and has moved |
| "Look closely", by hand and by keyboard | 1366x768 with less motion, 390x844, 844x390 | Good. On a phone on its side the button has its icon only |
| From the lobby to a dream's place on the invented land | 390x844, 844x390 | Good on the way there; the way home was seen to the end at 844x390 |
| The last day and the results, with a notch drawn in | 844x390, 390x844, 360x740 | Good after mending: the buttons of the results took two lines on their side and pushed the podium out of view |
| A deal with its story closed and open | 844x390, 390x664 | Good |
| The sculpture beside one, two and four pieces | 1366x768, 1920x1080 | Good. On a space with an owner it stands against the owner's bar, and from some sides it hides a little of the second piece |
| Every button for a thumb, with `tools/touch.mjs`: the story on eight cards, the lobby, the close look | 390x664, 844x390, 360x740 | Good after mending two. At 360x740 the tool cannot reach most dreams in the lobby, because it brings each to the middle of the screen, behind the chosen one. It could not on `claude/whole` either. They can be scrolled to, but the chosen dream is some 24 px taller there now |

**Not looked at:** the sculpture on Medium and above; a whole game by eye; Firefox and WebKit, but for what Check plays in them.

One thing met in passing: a bar as wide as the window, at the bottom, made this browser leave out as much of the canvas at the top. The bar in the lobby has margins, so it does not show there. I took it for a fault of drawing in software and did not look further. It may be worth remembering for the empty board in `whole.md`.

## Figures

The board is 459.4 KB gzipped of 461.7, where it was 461.0: the names of spaces, the small sculptures and what can be pressed are now fetched just after it (`board/Extras.tsx`). The towns and the world are as they were.

## Checks

**Every job of Check passes** on `9ac8a40`, the last commit with code in it (run 53039608984). The `world` job had to be run twice: the first time GitHub's machine spent all of its 20 minutes fetching packages for the browsers, and none of our code had begun.

An earlier run (53037542469) failed in `smoke:phones`, rightly: the new button for the story was 40 px high for a thumb. It is mended.

Here `go vet`, `go test ./...`, `npm run typecheck`, `npm test` (3,045 passed, and 3 skipped that need a tool for baking maps and run on GitHub), the build and the budget pass too. No test was skipped or weakened and no limit raised. One test was changed, as point 7 asks, and in the rig's test the pretended window of 844x390 now counts as a phone on its side.

## Left

- Dreams other than one's own, and the house, can be pressed but not reached by the keyboard. One's own has its button.
- To be seen on a real graphics card: that the camera is smooth and not too busy when several bots play quickly. How near, how long and how far round are the first lines of `camera/follow.ts`.
- On a short upright phone the title scrolls away when the story is opened, or hardly a line of it would show.
