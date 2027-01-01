# table-k: bills, letters and reports, and who is sent what

Branch `claude/table-k`, from `claude/table`. Check is green on `5721dd99` but for `TestEveryOtherRace`, which was red before me with the same figures: 81.1% and 80.4% ([run 53111850530](https://github.com/sir-flynn/to-good-wealth/actions/runs/53111850530)). So nothing here has touched the balance. This report is the only thing after that commit.

## For the owner to decide

1. **An adviser's offer is still played in the open.** When somebody hides tax or joins a scheme, the table sees the card, the answer and what came of it, as the rules of the game have it ("the table sees them say yes"). Only letters with the seal were to be kept back, so this is as it was. What they hide from then on is private, in the cash history too. Should such a card be private as well?
2. **A large sum that was hidden and found is still made public**, in the log, with the name, because the game says so. The sum itself no longer travels.

## 1. Who is sent what (the server)

In commits of its own, apart from what the page needed to go with it.

- **The table gets `Public`, and each seat its `Private` besides** (`backend/internal/game/public.go`). A player is sent to the others as `Seen`, a list of what is allowed. A new field of `Player` stays at home until somebody lets it in there, and a test fails if the list changes unseen.
- **Out of what the others get** are all the names in the task, and also salary, profession, pension, insurance, credit, shares, partner, hobby, the note with a present, what is wrong with a building, and what a fame that ended badly will cost later.
- **Kept, and why:** worth, points and stamps for the race; what stands on the board for the towns; `cashflow`, as everybody sees the cash move by it; the name somebody has in court; what became of a present, for its sender; money put down on a dream, which the board announces. New is `playedFor`, one yes or no, in place of `missed`.
- **Of a letter with the seal** the others get a card with its number, `tax` and `from`, and nothing else. A true one and a false one are the same to them, and a test holds the two against each other.
- **Two more ways it got out, which the review did not name:** the log had each sum and what was done ("sent a tax return, and £152 with it"), and what the board is told had `real` or `false` and the amount. Both are closed. The others read "A letter from the Ministry of Brown Envelopes came for Rafe.", and what it did to a name. Its player still reads the whole line.
- **On any other card** the others no longer get what VAT would take, tax on a sale or days in Britain.
- **The page** puts the two together in one place, as they arrive (`src/net/own.ts`), so everything that reads "me" goes on as it did. Of somebody else it has nothing in place of what it was not told. Of a borrowed sum the others no longer hear the monthly cost, as that would need their credit.
- **Saved games:** the server keeps none, they live in its memory, and a page is always of the same release as its room. What a browser keeps (the seat, and the results of past games) is not touched. Nobody looks on without a seat; the shared part alone is tested all the same.
- **`check.yml`**: `SINCE` is `origin/main` on every branch but `main`.

**Tests:** every field of a player filled with a mark of its own, and looked for in what each other seat and nobody's seat gets; ten stories of letters, each to its end; whole games of bots with every letter looked for; three people in a real room; and in the page `LetterStage`, the letter form, `CardStage`, `WatchStage`, the panel of the reel and `announcement()`, each with a marked letter that should never have been sent.

## 2. On paper (the page)

- **Bill:** 304 wide, torn off at the foot, one button under it. For bills, babies, redundancy, what happens to a business, and a stay somebody else is paid for.
- **Pay slip:** both sides with their sums, and what stays. Both sides always come to what was paid: what has changed since gets the line *Everything else*.
- **Letter from the Ministry:** white paper, a fold, the envelope in a ring, answers below on the table. Found out as false, it becomes a report.
- **Letter from people:** the same paper with no seal and no number.
- **Report:** a fresh start. **Hard month:** a story, with the real help first, before the answers, at every size.
- **Who you are**, the knighthood's letter, and what came with you into The Good Life.
- Emblems: bill, car, pram, box, spanner, pay packet, envelope.

Whoever looks on still gets the old small card, as that is M's.

### What differs from the drawings, and why
- **B-Bill says *Pay £540*, and this says *Carry on*.** The server has taken the money by the time the card is there, and the bank book shows it. Above it stand *Cash* and *Once it is paid*, as drawn, as long as nothing else has moved the cash.
- **B-Payday names rent and car.** The game has one sum for living costs. Things that pay are named up to three, and after that they are one line.
- **B-Escape is not a card of its own yet.** It belongs to the roll, which is H's. `ArrivalSummary` has the bar, the parts and the sum of the drawing, and looks right on dusk and on paper. The lines with points are not there.
- **B-Knighthood** opens in the side sheet that H's `Decision` opens, not at the middle right.
- **The seal** has lost the words round it, as the rules ask. The red stamp keeps them.
- The signature goes where a window is low, and "Department of…" in the lowest.

## 3. Looked at

`npm run table -- --keys` for my 25 moments at all 13 sizes: no fault. All moments of everybody: 2,360 pictures, no fault. Each moment was looked at in pictures at 1366x768, 390x844, 390x664, 667x375 and 844x390, and the hardest at 960x560 and 320x640. I set Bill, Payday, LetterPhone, Escape and Knighthood beside their drawings.

With the real board, drawn by software: a game against a bot to its end at 390x844 and 1920x1080, one between two phones (390x664 and 360x740), and the journey of two people. Two whole games of 49 and 50 rounds from the first space, at 1366x768 and 844x390. In these I saw the opening, bills, a redundancy, a business, a pay slip, a return and a letter from people on the real board, each at one or two of the sizes. **Not seen in a game with the board:** the hard month, a fresh start, a false letter found out, and the knighthood. They are checked in the made-up moments alone.

**Found that way and mended:** the first letter of a game came before its paper had been fetched, and lay there on dusk. It is fetched before the first roll now, and a card that comes sooner changes as soon as it is there.

**And one that Check found, in WebKit:** with a vote above it on a phone on its side, the opening's *Carry on* could not be reached. Under any question to the table a paper now scrolls as a whole (`papers/room.css`), and this holds for every `PaperCard`, so for I and J too. I tried six papers under a vote at all 13 sizes: every button can be reached. They are not among my moments, as `npm run table` takes the vote's own buttons for some that have left the card. Whoever owns the tool may want to mend that.

**Weakest:** the hard month at 960x560 shows one line of its story, and the rest is scrolled to, because its three answers need the room. On a phone on its side a pay slip with many lines is scrolled too; its sum is always in view.

No real phone and no screen reader was tried.

## 4. What it weighs

| Gzipped | Before | Now | Limit |
|---|---|---|---|
| The table | 137.9 KB | 141.8 | 142.2 |
| Bills and letters, by themselves | | 6.0 | 7, **a new line** |
| The first page | 124.2 | 124.6 | 133.2 |

**Plainly:** my piece adds about 10 KB in all and takes next to nothing away. It did not fit, so the papers are a download of their own, fetched 3 seconds into a game, with a new line in `budget.mjs`. No limit was raised. Until they are there, or if they cannot be had, the old card is drawn. `CompanyFacts` and `MonthlyLine` stay for as long as `CardStage` does.

## 5. For the one who joins

- **`BRANCH=claude/table-k BASE=origin/claude/table node design/table/owners.mjs` is red, for seven files and no others:** `ui/logic/announcement.ts` (asked for by the task), `ui/logic/away.ts` and `ui/logic/hardship.ts` (they read what is private now), `ui/render.test.tsx` (the same), `tools/budget.mjs` with its test (the new line), and A's `tools/player.mjs` (its player's shares come beside the state now). Check does not see it, as it only looks at pull requests. I have not touched the list to make it pass.
- **Anybody who reads something new of another player** has to let it into `Seen` in `public.go`, and into `Seen` in `protocol.ts`. Otherwise it is empty there, and no type says so.
- **Tools that read the socket** need `putTogether` from `tools/own.mjs`, or they miss this player's shares and letters.
- **The letter's answers** are J's `MendingAnswers` and `PricedAnswers`, dressed from outside by `Laid.module.css` through parts of their class names (`_answer_`, `_detail_`). `People.module.css` does the same to `ProblemNote`. If J has put those on paper, take mine out.
- `Laid.module.css` also lightens the cash that stands over any paper on a phone on its side, as it was too pale on the table. That belongs in `MoveCard`.
- `CardStage` shows *Check first* twice on a letter. It is seen only for the moment before the papers come.
- `fetchPapers()` has to be awaited in a test that wants the paper and not the old card.

## 6. Left

- The card of whoever looks on (M), the welcome as a card (H), and movement (P): the stamp does not fall yet.
- The pictures of every moment at every size are in the artifact `pictures-chromium` of that run, in the folder `table`, for three days.
