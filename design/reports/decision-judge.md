# decision-judge: what was done

The server half of the score for how well somebody chose. It is switched on (`judging` in `judge.go`), because it could be made fair by the measurements below.

## Done

- **The shape**, pushed first: `Choosing` in `types.go` and `protocol.ts`, sent as `mine.chose` once the result is fixed, with two made-up examples in `frontend/src/net/choosing.example.ts`. `showChoosing` puts a player's own score, and nothing else, in `result.shown`.
- **The judge**, in `judge.go`, `judge_deals.go` and `judge_cards.go`, with its words in `content/judge.json`. It judges the first group: small deals and their loans, haggling, strangers, repairs, letters and tax returns. "Reading the clues" is counted apart.
- **The rules** are in `docs/RULES.md` under "How well you chose".

## Does it change the game?

No. 600 games between bots, at tables of 2, 3, 4 and 6 and with some moves made for somebody away, were played on `life/empire` and on this branch. The states along the way, the ends and the next throw of the dice were identical. A test also checks that weighing a move draws nothing and changes nothing.

## Is it fair?

Five kinds of bot, 2,400 games at each size of table, with the kinds taking turns at the seats. Scores are averages, with the spread (standard deviation) from game to game in brackets.

| | 2 players | 4 players | 6 players |
|---|---|---|---|
| Careful: reads every word | 100 (1) | 100 (1) | 100 (1) |
| Ordinary bot: misreads one letter or repair in three | 91 (9) | 91 (10) | 91 (10) |
| Careless half the time | 86 (11) | 85 (11) | 85 (12) |
| Careless: chooses at random | 71 (13) | 70 (14) | 70 (14) |
| Says yes to everything | 48 (15) | 49 (16) | 50 (16) |
| Correlation with luck, lowest to highest | -0.03 to 0.06 | -0.07 to 0.00 | -0.06 to 0.00 |

- One game is enough to put a careful bot above one that is careless half the time 96% of the time, and above a careless one practically always.
- **Luck does not move it.** The test that changes every hidden fact and chooses again gives the same marks for all five kinds of card with something hidden.
- **Too few to score**: 13% to 39% of the seats, by table and by bot, and most at a table of six. The middle game has 10 to 15 judged choices. The later groups would mend that. With 8 or 9 choices the averages are nearly the same and the spread is about a third bigger, so ten could become eight. I left it at ten.
- **"You are choosing better"** (10 points, ten games against ten) would come by chance about one time in 69 to 131 for an ordinary bot, and one in 17 to 21 for a careless one, for each comparison.

What these figures cannot say:

- The careful bot finds the meaning of a letter or a repair in the same way as the judge, and bots haggle by much the same rule. So its 100 shows that the judge agrees with itself, not that it is right about people. No person has been scored yet.
- The score is not quite apart from how the game went: for ordinary and careless bots it falls a little as their points rise (-0.07 to -0.18), and for the one that says yes to everything it rises (0.12 to 0.31). I have not looked into why. My guess is that people who get on meet more letters, which those bots misread.

## Decided on the way

None of the numbers marked * was changed. These are additions, or where the design left room:

- **Haggling has two ends too.** The design counted only what an offer saves. By that sum it is a mistake to pay a firm seller's price, even where asking could lose a very good deal. So at the other end losing the deal costs all it would have brought, and the kinder answer counts. The worked examples for the flat at £78,000 still come out as written.
- **Good at one end and poor at the other** is too close to judge. That is how leaving the leak becomes "close".
- **A return that was put off** is judged once it is sent or collected. Judged at once, it would nearly always be too close, as sending it on the next turn costs only £100.
- **An offer on a deal that is not worth its price** is not judged, as it may be a way of saying no.
- **What a true letter would cost after the dream** is left out, as nobody can count on that.
- **Shares on cards** and **big deals in The Grind** wait for the later groups, though haggling over a big deal counts. So the laundrette in the worked examples is not judged yet.
- **Clues**: leaving a good hotel, and leaving a repair, are not counted, because they say nothing about how the card was read.

## Looked at on a screen

Nothing: this half has nothing on the page. `decision-page` has the screens.

## Tests

`go vet ./...`, `go test ./internal/game`, `go test -race ./...`, `npm run typecheck`, `npm test` and `npm run build` pass. Every job of Check passed on 206f1b2, the last commit with any code in it. Only this report came after it.

## Left

- The later groups in the design.
- To see how the score behaves with real people, and whether ten choices are too many to ask for.
