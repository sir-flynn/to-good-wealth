# table-l: the dream, stays, giving, and news for all

Branch `claude/table-l`, from `claude/table`. Check is green on `4e091ba8`, in all three browsers, but for `TestEveryOtherRace`, as known from the join and with the same figures: 81.1% for the normal race of two without the running start, 80.4% for the short one ([run 53107834976](https://github.com/sir-flynn/to-good-wealth/actions/runs/53107834976)). Only this report comes after that commit, and its pictures are in the artifacts of that run.

## 1. Done

| What | Form | File |
|---|---|---|
| An evening out, a place to see | Deal, with the passport's own stamp beside the price: an empty frame until you go, ink once you have | `forms/outing` |
| A stay in a hotel | Offer. The seller's words, which are the clue, come first at every size | `forms/stay` |
| Giving | Deal: what it costs, the tax relief, what the cause gets | `forms/giving` |
| Your dream | Deal with its picture; Offer when there is something missing, as there is more to say then. Yes, put a part down, and no look alike | `forms/dream` |
| The last money | Four answers alike, as in B-LastMoneyPhone | `closing/{Backing,LastQuestion}` |
| A dream won, the last lap, a gift to everybody | Paper with one thing to press. A dream that is won has the brass corner | `closing/TableNews`, `craze/LegacyNews` |
| Somebody else's card of these kinds | Small paper: whose, the price, what came of it. No cash, loan or advice of anybody | `card/YesOrNo` |
| Emblems | Eight sorts of place and the jar, each drawn from the mark of its stamp in the passport | `emblems/places` |

`LastBuys` uses the colours by what they do, so it can lie on dusk now and on paper when H has its slip.

**Found on the way:** my first version had lost how many days a stay or a visit in Britain uses of your tax year. A test caught it. It is back, and so are the payday that came in with the card and a loan that was forced.

## 2. Looked at

- `npm run table -- --keys` for my moments: 456 pictures at 13 sizes, no faults.
- Whole games on the real board in Chromium: `smoke`, `smoke:phones`, and `smoke:bots` at 1366x768, 1920x1080, 390x844 and 844x390. `smoke:phones` plays at 390x664, 360x740 and 844x390.
- The introduction, as it plays two of my cards in its old panel. A large sum was cut off there; it is now sized by the paper it stands on.
- 3,517 tests pass, 25 more than before, eight of them in `private.test.tsx`.

How it looks: one family with the sheets of wave 1. Weakest are the small phone on its side, where the words of most cards have to be scrolled, and the evening out on a wide screen, which has much empty paper.

## 3. Different from the drawings and the rules, and why

- **Only B-LastMoneyPhone is of my cards.** The rest follow the rules and B-Deal, B-Scam and B-Escape.
- In the last money, "£650,000" reads "£650,000 a payday", as the game says it. The line that explains the dot on a seat is not there, as the seats have no such dot. Where there is little height, "Only you know…" stands above the answers.
- A stay is an Offer and not a Deal: with a picture over the whole width the clue had to be scrolled to.
- The price of a dream has its stamps in a row below it, not beside it. Seven figures leave no room.
- The button still says "Buy The equestrian estate", not "Buy it": the tools and the introduction look for the name.
- With too little cash the picture shrinks and figures that can wait go among the words.
- A card for somebody else has no emblem: `PaperCard` shows none outside a dealt card. B-Others has one, and that is M's.

## 4. Weight

| Gzipped | Before | Now | Limit |
|---|---|---|---|
| The table | 137.9 KB | 141.9 KB | 142.2 KB |
| The last question, by itself | - | 2.0 KB | **in no line of the budget** |

**To be plain about it:** the table is under its limit partly because the last question is now a download of its own, fetched in the last lap. I wanted to count it with the end of a game (17.6 KB with it, of 20), but `budget.mjs` belongs to 0. Of the 4 KB, a good part is `PaperCard`, `Answers`, `Figures` and `Emblem`, which the game uses here for the first time. **H to M each bring those too, and the pieces together will be over the limit unless the old parts go when they are joined.**

## 5. For whoever joins

1. **Add `src/ui/closing/LastQuestion.tsx` to "The end of a game" in `tools/budget.mjs`.**
2. **Take out of `CardStage` and `CardActions`** (I's files) what is for `dream`, `residency`, `splurge`, `visit`, `giving` and `backing`; nothing reaches it in a game. `StayFacts` and `useLeftOut` can go with the last of it. Some tests in `render.test.tsx` and `afford.test.tsx` still draw these kinds through `CardStage`, and have to ask the forms instead.
3. **No longer used:** `affairs/ReserveOffer` (J's) and `dream/FromNowOn` (C's).
4. `card/YesOrNo` leans on I's `Purchase` and sets the size of its buttons. If I has changed what `Purchase` draws, look at the three answers of a dream that is too dear.
5. The gift to everybody shows the sign until K has drawn `bill`. There is no flat `picture` or `roofs`: a dream has `card/DreamEmblem`, which J can use for a favour.
6. On a small phone on its side `MoveCard` writes the cash straight on the table above a paper story, 3.9 to 1. I gave it a ground for the last money only. J's stories need the same, best in `MoveCard` itself.
7. In the introduction my cards are paper inside the old dusk panel, and on a phone the second answer is half under the edge. It works, and waits for O.
8. At 320 wide, "None yet" is cut on the face of the passport beside a card (H's). My moments have two stamps, so they do not show it.

## 6. Left

- No real phone and no screen reader was tried.
- Nothing moves yet: the lifting of a dream that is won and the coming down of the stamp are P's.
