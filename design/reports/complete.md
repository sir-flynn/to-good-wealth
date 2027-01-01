# complete: one version with everything in it, cleared out

Branch `claude/complete`, from `origin/claude/table-mend-2` at `464bb23f`. Everything is joined, cleared out and played.

**Check on the last commit of code, `64b6e71fcd2c17d6bec1517abb8326ae3f0331f9` (its `headSha`): every job is green, in Chromium, Firefox and WebKit, but `TestEveryOtherRace`**, as known and with the same 80.4% and 81.1% ([run 53152676270](https://github.com/sir-flynn/to-good-wealth/actions/runs/53152676270)). This report is the only thing after that commit.

## For the owner to know first

1. **This has to come to `main` as one new commit, never by a merge.** Older commits of this history still have pins of private homes more closely than a kilometre. Nothing in the files of today has. On a branch the guard only warns of it; on `main` it stops (`guard.mjs --since origin/main --onto-main` fails here, as it should).
2. **In The Good Life the bank book no longer says how far the dream is, or the reputation.** Both stand behind their own things, the picture and the plate, and the passport says it too once it has its stamps. This is what taking `HeadlineProgress` away comes to. In The Grind the book still says how far it is to leaving.
3. **"There is more below" looks different.** The words used to fade at the edge, which a script measured. Now the edge is in light shade, which the styles do alone.
4. **No real graphics card, real phone, real maps or pair of ears had any part in joining this.** The list for the laptop is at the end.

## 1. What was joined

| | At | How |
|---|---|---|
| `claude/table-film` | `540f0ea6` | merged |
| `claude/table-motion` | `17f26c04` | merged |
| `claude/scene` | `3e96dda5` | merged, in two goes, as its last mends came later |
| `claude/sounds-2` | `8cdecc57` | merged. Every sound is byte for byte as there |
| **The places: `life/places-2`** | **`7a1ae8bb`** | as files in fresh commits, none of their history: first `dfb4f6de`, then what came since. `dreams.json` differs from `claude/table` in pins only, which a program compared |

`claude/judging` and `claude/packs` are left out. Nothing in the places' own folders was changed, so later commits can be brought over in the same way: `git diff 7a1ae8bb origin/life/places-2`, applied as a patch.

**Where two had done the same thing, this stayed:** the mend's way for a thing to deal the card it has waiting, its `Lying` (a plain group) with movement hooked to it, the film's things that are no buttons, and for the guard in Check both the mend's range of commits and the places' rule for `main`.

**Lost by joining: nothing that I know of.** The film's `useTell` had gone back into the stage of the roll, where the mend had just taken it out; the mend's way stayed, or what is told once would have been remembered twice.

## 2. What git did not show

| | What was found |
|---|---|
| *Go straight to the end*, for the last person left | A test of the film looked for it by the dice. The mend has put it behind the flag, and it is there |
| The film and movement | The film lays its table by itself, so movement would not have come. It has it now: cards, the throw, things, cash, leaving The Grind. In the film no card shows the stamp, so it comes down on the passport itself; a game does the same wherever no card shows it |
| A fresh start | Cash and what somebody owns are held back until the piece stands, but the roll is not. So it goes by what has gone by then, and not by when the roll says so |
| Level, house, bay, journey | In a real game the house was pressed, turned and brought close, the level changed meanwhile, then back to the board and out to the bay. In another the level was changed while a place was made ready: it was made again for the new level, the flight set off, and came home. Nothing was wrong |
| A large monthly sum on a phone on its side | *+£6,000,000* ran out of the card. It did at eight of the thirteen sizes, and is not from the joining: no moment had sums so large. Long sums are smaller now, and the second goes below the first if it has to. Two new moments hold it. My first mend let any sums do so and broke nine other moments, which Check caught |
| After a tap | The next button under the finger looked pressed, pale and not lamplight. Only a real pointer does that now |
| `smoke:phones` in WebKit | Failed once, because a download was on its way as the tool cut the line. That grumble is let pass, only between the cut and the mend of the line |
| `levels` | Failed once on GitHub, on a commit before the last mend of `claude/scene`, which was made for just that |

## 3. Notes of the task

- **Less motion:** the system's wish is what the setting begins with. Once a player has chosen, on or off, that is kept and obeyed, by the table, the styles and the camera alike. No style asks the system any more (`settings/calm.ts`, and a test over every case).
- **The stamp** has a curve of its own, `cubic-bezier(.7,0,1,.5)`, within its 180 ms. It is in the rules.
- **A fresh start:** once the report lies there, keys and shares slide off the right edge, and empty ones come up. On an upright phone the card lies over all of it, so it is not seen there. What others are sent has nothing to do with it, as only your own things are on your table.
- **The film** was watched from beginning to end, moving, at 1366x768, 390x844 and 844x390: twice, the second time with all that is here. A count of what moves in it has every card, every change of cash, both stamps and the way out of The Grind, and nothing left behind at the end.

## 4. Cleared out

- **Gone:** `covered` and `lines` in the store, `insetsForClose`, `useCrowded`, `useLongRead`, `useMoreBelow`, `atPost`, `HeadlineProgress`, `DreamButton`, the visible half of `DreamReady`, and `ActionPanel.module.css`, which is `MoveParts.module.css` now. A search for each finds nothing but in `design/`, where the plan tells its own history.
- **Found with a tool** (knip, and a small program for styles), used by nobody or only by tests: `HonourNews`, `choices`, `stillOpen`, `standings`, `Total`, `isWide`, some finishes of the old house, a balustrade of the towns, and types of the pieces.
- **Tests:** those of `choices`, `stillOpen` and `standings`, and the one for lines at the top of a phone, went with what they tested. The one for crowded turns asks the same of what took its place, and so do the camera's. `mounted.test` no longer asks whether something says that there is more below, as no script does. Two that looked for the dream in the bank book look behind the picture and in the passport.
- **Words:** `docs/DESIGN.md`, the README of the frontend, the plan (section 15), one line of `docs/RULES.md` (letters are in the envelope) and one of the help ("In your bank book", not "Under Money").

## 5. Weight

Gzipped. No limit was moved.

| | `table-mend-2` | All joined | Now | Limit |
|---|---|---|---|---|
| The table | 141.8 KB | 143.0 | **140.1** | 142.2 |
| The cards | 28.2 | 28.1 | 28.1 | 28.5 |
| What moves | | 4.3 | 4.6 | 4.6 |
| Sheets that are seldom opened | | | 3.2 | 3.5, new |
| The board | 409.0 | 419.0 | 418.9 | 461.7 |
| The world | 87.8 | 114.3 | 114.3 | 120.0 |
| The first page | 126.1 | 126.7 | 126.7 | 133.2 |

Of the 2.9 KB that the table lost, about 1 was cleared out, and 2 are the sheets of the wide world, its contracts and the public works, which come right after the cards. **What moves has nothing left**, and neither has what the page needs of the heaviest place (8.0 of 8.0).

## 6. Proof

| | Here | In Check, on the last commit |
|---|---|---|
| Types, build, budget, owners, folders, guard with `--since origin/main` | pass | pass |
| Tests of the page | 4,886 pass, all of them one commit before the last, and those of the interface on it | pass |
| Go, `vet` and all tests | pass but `TestEveryOtherRace`, run on the joined places. Only their pins have changed there | the same |
| `npm run table -- --keys`, all 13 sizes, and `--motion` | 5,417 pictures, on the last commit, and every movement, some commits before it, without a fault | pass |
| `smoke`, `smoke:phones`, `smoke:bots` | pass, in Chromium, some commits before the last | pass, in three browsers |
| `levels`, `resize`, the journeys | pass, some commits before the last | pass |
| `games`, the flight to the invented island, the towns, `world:shaders` in both halves | not run | pass |
| `stage` | differs by 1 of 255 in some dots, as on older branches: the Chromium here is older than the one the repository asks for | pass |

**A game of `origin/main`:** the server keeps games in memory alone. In a release as usual, games go on with the old release on its own page, which the tests of the front desk hold. I tried the other way, by force: a game on `main`, its server replaced by this one at the same address. The open page comes back to the first page and says "That game has ended. Create a new one, or join another." Name and settings are kept, and a new game begins.

## 7. Looked at

Chromium, drawn in software, with the real board but where it says otherwise:

- **Whole games to the podium against a bot** at 1366x768, 1920x1080, 390x844 and 844x390.
- **Somebody who buys, haggles and borrows**, seven minutes each at 1366x768 and 390x844 with everything moving: 7 offers made, 13 things bought, 6 times the bank, a false letter, a redundancy, the way out of The Grind. Nothing got stuck, nothing was left behind by what moves, and the console stayed empty.
- **The sheets of `npm run table`**, without a board: 77 pictures by eye, at 1366x768 and 390x664. All others only by the tool. It looks like one table by one hand.
- **The film**, as above, and **the journeys** at their three sizes.

The weakest: at 390x664 a case still shows only part of its evidence above the answers. On an upright phone the bank book passes over a card that is being dealt. In the film's first second after the board has come, the camera is still on its way to the castle.

**Not looked at:** Firefox and WebKit by eye, a real screen reader, the places (here only their tests, their shaders in Check, and the invented island).

## 8. For the owner's laptop

What only a real card, the true maps and real ears can show:

1. **From Low to High and back in a game**, and while a place is made ready: does the old picture go on? `npm run levels -- --card d3d11 --size 1920x1080 --levels medium,low,medium,high`.
2. **The house by day**, from the seat and close to: how long a picture takes, at Medium and High.
3. **The places** have been measured there already (`places-true.md`), but by themselves. Fly to a few from a real game with this table round it, above all at 1920x1080 at High, where 21 arrivals were over 30 ms.
4. **Movement**: a card coming, a payday, the way out of The Grind, and the stamp, which should feel heavier now. Then on a phone, where the step in which a card comes may be noticed.
5. **The film** on a laptop and a phone, with sound: the stamp is heard as it lands.
6. **The knighthood**, with its new sounds, and the first press on a real iPhone or Mac: does the sound start, and go on?
7. **Words that go on below the edge** of a card on a phone: is the shade enough to see that there is more?
8. **Reduce motion**, asked for by the system and then turned off in the game: after closing and opening it, things should still move.
