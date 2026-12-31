# more-stories: what was done

Branch `claude/more-stories`, from `life/empire`.

## Done
- All 78 properties and businesses among the small and big deals of The Grind have two more titles and stories, 156 in all, in `others` beside the first ones. The figures and the class are written once, so they cannot differ. The six share companies are as they were.
- `wordings.go` chooses the words as a game starts, and they last for that game: in the packs, at the start-up space and for what everybody begins with. A rematch moves each deal on to its next words, so a table hears all three before one comes back.
- The words have a generator of their own (`VaryWords`), which only a real room sets. Without it every deal keeps its first words, so simulations, seeded tests and the reel are untouched.
- Two rules go by a deal's title. The five sellers with a line of their own have one for each new title, with the same mood, and VAT knows the new titles of the three businesses whose customers are not the usual ones.
- `docs/RULES.md` says how it works.

## How it is tested
- The same dice are played with and without the other words, for six seeds, with 2 to 5 players, and into the rematch where the first game ends in time. Every bot makes the same move, the state is the same once the words are put back, and the next throw is the same.
- Every version of every bad deal, and of those that pay little or hint at the seller's need, has its clue listed in `wordings_test.go`. A test fails if the words go, or if a bad deal is not listed. It cannot judge whether two clues are equally plain: that was done by reading them side by side, and another pair of eyes would be welcome.
- Titles and stories are all different, within a length, and pass the check for words the game does not use.
- `go vet`, `npm run typecheck`, `npm test` and `npm run build` pass. `go test ./...` passes but for the uncertain test named at the end. Check passed whole on 283ce8e, the last commit before this report: https://github.com/sir-flynn/to-good-wealth/actions/runs/53004780676

## Figures
150 tables and a rematch at each, with two and four players. Of the small deals in a rematch, 0 and 0% had been told in the same words in the game before (19 and 32% without this change). Big deals were at 0% already.

## Looked at
Chromium, drawn in software, with reduced motion, a long name and the deals chosen with the keyboard, at 1366x768, 390x844 and 844x390. The longest title and the longest story were put on real cards. Titles take two lines at most, nothing sticks out sideways and the console was clean. Nothing needed mending.

## Names
The titles describe a thing ("Garage behind the chemist") and do not name a business. The ones that sounded most like a name were searched for, not all 156. One was changed, as there is a real Platform Two Café.

## Left, or worth knowing
- The deals of The Good Life were left alone: each already has two sound stories and two with a snag. They still have one title each.
- On a phone on its side the page hides the story of every deal, and on a laptop it is below the figures. It was so before, but the words are where the clue is, so somebody may want to look at that.
- `TestTheLastQuestionWaitsForEverybodyAndForNobodyTooLong` in `internal/room` fails about half the time on `life/empire` as well (1,499 of 3,000 runs there, 1,459 here), as it expects the players in one order. `claude/idle-and-empty` has a mend for it, so it was not touched here.
