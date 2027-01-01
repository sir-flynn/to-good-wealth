# table-j: stories and offers

Branch `claude/table-j`, from `claude/table` at `0104f7f9`. Page only.

## Done

Every card about people is paper now: strangers, the press, problems, callers, something to mend, the car, hobbies, favours, advisers, contracts abroad and their notices, turns of fame, the casino, somebody new and the last choice.

- **One shape** for all of them (`affairs/Told.tsx`): emblem beside the title, words, figures, answers. The seven forms only say what goes where.
- **Answers** stand on lines of their own, the name at the left and the price at the right, with what it leaves you below. None looks dearer than another. Once nothing is left to answer, there is one solid button.
- **A card gives way in steps** (`affairs/useBrief.ts`). First the emblem goes and the words get smaller, then the facts join the words, and only then is there anything to scroll to. The end fades where there is more.
- **15 emblems** in `emblems/people.tsx`.
- **Somebody else's card** is the same paper without the emblem, and nothing to press. Who sees what has not changed.
- The cards were played in the real game and in the introduction, where they lie on the old dusk panel until O.

## Measured and looked at

| | |
|---|---|
| `npm run table` | all 2,503 pictures clean at the 13 sizes, 468 of them mine |
| With the keyboard | my 36 moments clean at every size |
| Whole games against a bot, with the 3D board | 1366x768, 390x844, 844x390, 1920x1080 |
| Between phones, and the game of two with the reel | both pass, with the question to the press whole at 1366x650 and 667x375 |
| Unit tests | 3,522 pass, 30 of them new |

**Not done:** a whole game at 390x664 by itself. The game between phones covers that size, and so do the made-up moments. No real phone and no screen reader was tried.

The story of B-Story and the problem of B-StoryPhone and B-StoryShort stand as they are drawn, the stranger of B-Scam nearly so. The longest problem (278 letters) shows whole with its three answers at 1366x650 and 390x664. At 667x375 it does with answers of usual length; with the three longest answers put together its last line has to be scrolled to.

## Check

[Run 53108850937](https://github.com/sir-flynn/to-good-wealth/actions/runs/53108850937), on `2cf42f59`, the last commit before this report. Everything is green but `TestEveryOtherRace`, as known, with the same two figures as in the report of the join (80.4% and 81.1%).

**Firefox was red the first time, and green when its job ran again.** `smoke` said *Nobody was asked what becomes of it all*, which is a card of mine, so I looked for the cause before running it again. That question goes only to somebody who still owns something. In `smoke` each player has one business, and a card of the game can close it. I played 12 games with what each owned written down: in 2 of them one player had lost their business and was not asked, and everybody else was. If it happens to both, the tool complains. That fits the failed game, which went on for 35 turns where others take about 17, but its record does not say what the two owned, so it is not proven. `tools/smoke.mjs` is A's, and I left it as it is. It should only expect the question when somebody has something left.

The pictures of all moments are in `pictures-chromium` of that run.

## What differs from the drawings, and why

- **What an answer leaves in cash** stands under its price. No drawing has it, and the plan says that it must not be lost.
- **Question marks** beside the facts of a stranger and the worth of fame have stayed. They were there before.
- **B-ScamSide** has an emblem. With the question marks there is no room for it, and two of the facts may take two lines.
- **On its side** the answers stand in one line under everything, as the plan says. A story then has the whole width.
- **B-StoryPhone has a bell** for guests. `emblems/names.ts` gives them the suitcase.
- **At 1366x768 a card is as high as what is in it**, so some are lower than drawn.
- **"Continue"**, where the rules say *Carry on*. The word is in `logic/cardMoves.ts`, and other tests look for it.
- **Casino:** the facts of the evening are among the words, and may have to be scrolled to on small windows. Three rows of choices and the way out take the rest.

## Weight

| Gzipped | Before | Now | Limit |
|---|---|---|---|
| The table | 137.9 KB | **141.9** | 142.2 |
| The emblems, by themselves | – | 2.5 | no line of their own |

**Please read this before joining.** With the emblems inside, the table was about 2.5 KB over its limit. They are now fetched by themselves, right after the table, and a card never waits for one. That brings the table under its limit, but the two together are 144.4 KB, and **`budget.mjs` does not count the emblems anywhere**. I did not touch that file. It should get a line for `src/ui/affairs/drawEmblem.tsx`, and it is for the owner to say whether emblems may stand outside the 142.2.

About 1.5 KB of what was added are shared parts that no card had used before (`PaperCard`, `Figures`, `Rows`), so I, K and L will not bring them again. **Only 0.3 KB is left for the other pieces**, until `CardStage` and `CardActions` go.

Taken out: `Clock`, and the styles of `CrazeFacts`, `MendingNote` and most of `ProblemNote`, `RowNote` and `CrazeOutcome`.

## For the one who joins

- **`CardStage` and `CardActions` (I's) still import my parts.** They no longer get any of my cards, so what they have for approach, craze, casino, partner, last and affairs can go. `closing/LastChoices` goes with them.
- **K:** the letter from people who count on you still uses `PricedAnswers`, `ProblemNote` and `LetterOutcome`, and `LetterStage` uses `MendingNote`, `ApproachFacts` and `MendingAnswers`. Their props are the same, but for an optional `found` on `ApproachFacts`.
- **M:** somebody else's card comes from these forms, whole and in small type. If the small card should say less, `theirs` in `Told.tsx` is the place.
- **A shared fault, not mended, as the files are 0's:** on an upright phone `placesFor` never leaves room for the emblem of a card that is not a deal, as `MoveCard` gives it the same height with and without. So `Told` draws its emblem itself. K's bills and reports will meet this too.
- **Styles that reach into shared parts:** `Told.module.css` lays `PaperCard` out anew on its side, and sets the colour of the cash above it, which was too pale at 667x375. Both belong in `PaperCard` and `MoveCard`.
- `Choice` has two lines of price, which `Answers` has not. They could become one.
- The plate says *Reputation 58* past its edge when it is one line of 44 on a phone. That is H's face.
- Two tests of mine changed: the clock of fame now comes before its rule, as drawn, and a letter's answer is read with a full stop before the price.

## Left

- Until the emblems of I, K and L are in, something to mend, the car, letters about money and favours show the plain sign.
- Nothing moves yet; that is P's.
