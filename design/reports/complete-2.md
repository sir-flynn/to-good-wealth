# complete-2: the whole, mended after its two last reviews

Branch `claude/complete-2`, from `origin/claude/complete` at `38342917`. All thirteen points are done.

**Check on the last commit of code, `3ce3a2acc1efcd5568977cce8f175baac0fec285` (its `headSha`): every job is green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`**, as known and with the same 80.4% and 81.1% ([run 53162775894](https://github.com/sir-flynn/to-good-wealth/actions/runs/53162775894)).** This report is the only thing after that commit.

## For the owner to know first

1. **In The Grind, *Something private* can still be worked out.** The hard month is sealed now and has the log's words for any visitor. But the man with an honour for sale comes only in The Good Life, and a letter says that it is one. So whoever knows the rules by heart can tell what a sealed card without a letter is in The Grind. Only a second private thing in The Grind would cure that, which is a change of the game.
2. **Of others the page says at most "90% or more".** With unpaid VAT somebody may seem to cover all they spend and still not leave The Grind, which would tell on them. So the server sends of nobody that they are past nine tenths: above that, the `expenses` it sends are more than they really are. Your own figure is exact.
3. **Cash still tells what cash tells.** Somebody who knows each salary and adds up every payday can come to an opinion. `docs/RULES.md` says so now.
4. **The board and the dreams never have the page reload either.** They were not on the list, but they have a fallback. They are asked for until they come, and after three failures with a line there is a notice with *Reload* on it.
5. **This still has to come to `main` as one new commit, never by a merge**, as `complete.md` says.

## What is done

| | Cure | Test |
|---|---|---|
| 1. VAT in the sums | `seenFinances` in `public.go`: passive and cash flow have the till in them, so they agree with the holdings and with the payday in the log. What the owner is sent is as it was | `TestTheSumsSayNothingOfTheVAT`: in the drawer, split, registered and neither, each at three costs of living |
| 2. The hard month | Sent as `sealed`; *had a visitor* in the log, whatever was answered or not | `TestNobodyElseIsTold`, which reads what is sent now and not the state |
| 3. Rules | Both notes are in | |
| 4. The page that reloads | `part.ts` names what nobody can play without: the lobby, the table, the cards, and the privacy page, which is all there is at its address. Only these reload, after 5 quiet seconds: no sheet, no move of your own, nothing dealt, nobody moving, and looked at once more right before. Then presses and keys are swallowed. All the rest goes through `spare.ts` | `newRelease`, `part`, `spare`, `causewaysFor`, and the true case in `phoneGame` |
| 5. Less motion | Kept only once the setting was pressed | `calm.test.ts` |
| 6. The delayed figure | A copy of the old one lies over the new one. React's text is never written to | `holdBack.test.ts` |
| 7. A first press | Used up only if the card is on the page to be dealt, or folded away with the rest | `mounted.test.tsx` |
| 8. Sound | 5 seconds, then the next press tries again | `engine.test.ts` |
| 9. The workshop | 30 seconds of silence, and twice as long after each time, or a slow machine would never have anything | `workshop.test.ts` |
| 10. Letters from the right | U+10800 to 10FFF and U+1E800 to 1EEFF too | `apart.test.ts`, with 21 scripts |
| 11. `check.yml` | Runs by itself for `main` alone | |
| 12. The guard | `pictures.mjs` reads PNG, JPEG, WebP, GIF and AVIF, in earlier commits too. Commit messages, tags and their names are read as files are. Nothing was found in what we have. **The line about the hook was there already**, with a test | `guard.test.mjs` |
| 13. `webgl-constants` | **Not in the build**: only `detect-gpu` wants it, which we do not use. Its own file says MIT. `licences.txt` is unchanged, and its tool now reads such a file, or stops if nobody knows the licence | |

## Found on the way

- The paving's pictures were never asked for again once they had failed.
- The first notice was too wide for a phone, and lay over the question about a pause there. `smoke:phones` in WebKit caught it. Now it is short, its button is as high as a thumb, and on a phone it waits while a card, a question or a headline is out.

## Proof

| | Here | In Check, on the last commit |
|---|---|---|
| Types, build, budget (no limit moved), owners, folders, guard with `--since origin/main` | pass | pass |
| Tests of the page | all 4,914 pass | pass |
| Go: `vet`, and all tests but the seven long simulations | pass, without the race detector | the same with it, and the simulations pass but `TestEveryOtherRace` |
| `smoke`, `smoke:phones`, `smoke:bots` | pass, in Chromium, on the last commit | pass, in three browsers |
| `table -- --motion` | pass, some commits before the last | pass |
| All sizes of `table`, `levels`, `resize`, `games`, journeys, shaders | not run | pass |

- **The true case:** parts of the board are refused from the lobby on, the line is cut, the phone is turned with the help open, and the page has to be the same one until the podium. The same test fails on `claude/complete`, where the part never comes. In Check what was missing was asked for again in Firefox, and offered in words in WebKit and in Chromium.
- A whole game with those parts refused for good, in Chromium: no reload, and every button within reach. The test itself then ends on the downloads that it refused.

**Weight**, gzipped: the table 140.2 KB (140.1 before, of 142.2), the first page 127.5 (126.7, of 133.2), the board 418.9 as before. What moves on the table has nothing left of its 4.6.

## Looked at

By eye, in Chromium drawn in software: the notice in a real game at 1366x768, 390x844 and 844x390, with the long name, and pressed away by keyboard; the board behind it; the sealed card at the same sizes; and the payday going into the book, where the old figure stands exactly where the new one comes.

**Not looked at:** Firefox and WebKit by eye, a real phone, a real sound device that hangs, a screen reader.

## Left

Nothing of the task. Point 1 above is for the owner to decide.
