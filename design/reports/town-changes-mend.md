# What the reviews of the changes in towns left to do: report

Branch `claude/town-changes-mend`, from `claude/town-changes`, with the last commit of `claude/towns-on-board` (d6aa4c9) merged in. Page only.

## The twelve points

All twelve were true of the code. Two need a word: see 7 and 9.

| | What is done | Where |
|---|---|---|
| 1 | A touch, a key, Escape, a vote, a question or their own turn has the board back in 0.6 s, from any stage of any visit nobody asked for. The stop half way comes only after a visit that had all its time. A pinch or a scroll there goes closer, as the words say; one finger or any key ends it | `Escort.ts`, `Coach.ts`, `hands.ts` |
| 2 | A card counts as answered only if this page saw the same card, on the same turn, before it was taken | `CardWatch` in `visits.ts` |
| 3 | Staying at a town does not count as moving | `Coach.isMoving` |
| 4 | What leaves is played first and lets go, then the rest waits for the drawing. My own visit is then the long one, so that both are seen | `beacon/Shows.ts`, `tripFor` |
| 5 | `follows()` is `Escort.ts`. `escort.test.ts` runs it with the real camera coach and counts until the board has its camera back, for seven things that may happen at each stage, against conditions written out in the test | |
| 6 | See below | |
| 7 | The buttons are `aria-disabled` and say why. "See what has changed" stays until the player has gone; it also used to go by itself after eight seconds, and no longer does | `TownBar.tsx`, `VisitTown.tsx` |
| 8 | The bar has one button that changes its words, so focus stays on it. Arrow keys, + and − look round a town | `hands.ts` |
| 9 | Only the visited town's blocks are asked about, and each sine and cosine is worked out once | `GroundsOnBoard.over` |
| 10 | The shaders of the light, and of a block that goes up, are made as soon as there are towns, and nothing begins before they are ready | `TownLife.tsx`, `spareRising` |
| 11 | Remembered for the game, also while the tab is hidden. Another game or a rematch begins again. A page that is reloaded can only go by what somebody has then | `Buyers` in `changes.ts` |
| 12 | Done | `knownVisits` in `settings/defaults.ts` |

## The building that arrives

**In the game it is now laid as on the test stand**: course by course with a bright edge on High and Ultra, evenly on Medium, then the roof, then the lamps. On Low it
comes up in one piece and then lights, as towns.md asks. The handle's
`Shown` carries the shapes, their ranges, the two pictures and the light, and each block says how high it is, worked out in the worker. The old ground stays until the new drawing is there.
Something that grows starts from its real height before.

## Looked at

In Chromium drawn in software, in the real page, with `node tools/towns/live.mjs`, which is new. It moves the page's clock itself, so the moments are right however slowly it draws. **It
says nothing about smoothness.** The console had no errors.

| | |
|---|---|
| Small purchase | High 960 x 600, beside the test stand: the same courses, edge, roof and lamps. Medium 390 x 844. Low 1000 x 625, 390 x 844, 844 x 390 |
| Tall building | High 960 x 600, Low 390 x 844 |
| New rank | Medium 1366 x 768. The public work is simply there, as before |
| Two at once | High 960 x 600, Medium 844 x 390. Only my own town was in the picture; the other light was not seen |
| One thing sold and another bought | High 1366 x 768 |
| Growth, a sale | Low 1366 x 768. The sale is far off and hardly seen from the seat |
| Reduced motion | Low 1000 x 625: nothing moves, and the button offers to go |
| Keyboard alone: there, round and back | 390 x 844, 844 x 390, 1366 x 768 |

Mended after looking: the camera was framed on the trees that stood there before, so a tall building left the picture; upright, the bar half covered "See the whole bay" and the roof; on its
side, the hint stood in a large empty box; the words for looking round were too wide on a laptop.

A long player's name was used on the two Medium phones, but the bar shows only other people's names, so **a long name in the bar was not seen**. Nor were Ultra, a fresh start, a float,
the list of players with its new line, or a real graphics card.

## Figures

- **Time away**, over the recorded game of 29 minutes, way home included: 101 to 126 s in 27 to 34 visits, of which 19 to 25 lasted 2.5 s or more. The old report said 82 to 99 s. It is corrected.
- **Choosing an angle**, six full towns, 1,008 choices in Node on this machine: 1.95 ms at worst, against 5.15 for the old way. The 38 ms of the review was not measured again in a browser.
- `npm run budget`: the towns 82.8 KB of 90, the board 457.8 of 461.7. `TownLife` is 13.6 KB more, which the tool does not count. Together that is 96.4, over the 90 of towns.md.

## For joining `claude/journeys-in-play`

Tried in a merge that was not kept: with these changes it type-checks and the tests of `scene/world`, visits, settings and pace pass. It was not looked at in a browser. On this side, a visit
already waits for whatever has the camera, and nobody can press their way out of a journey.

1. `settings/defaults.ts` and `settings/SettingsDialog.tsx` conflict. Keep both sides of each.
2. `scene/world/useJourneys.ts`, in `around()`: add `director.visit !== null || loan.lent` to `busy`, with imports from `../camera/director` and `../camera/loan`. A journey then waits for a
   visit instead of being lost or cutting it short.
3. `scene/world/WorldPanels.tsx`: `const atTown = useGuide(({ at, hint }) => at !== null || hint)`, from `../town/guide`, and `!atTown &&` before the offer.
4. `scene/world/WorldPanels.module.css`: add `var(--town-bar, 0px)` to three sums. `.offer { bottom: calc(24px + … ) }`, the same for `12px` in its landscape rule, and `top: calc(112px + … )` in
   its portrait rule. The variable is the room the town bar takes, and is not there without towns. `.offer[data-over]` needs nothing, as the bar is gone by then.

## What is left

- **A short visit ends as the lamps come on**: 3.4 s, where the building needs 4.0 with the way there. They are seen while the camera draws back. Longer would break the notes.
- In a window under about 1100 wide, the log can cover the foot of the building.
- The shadow of something sold stays until the town is drawn again, a moment later.
- What the old report lists as left, apart from its first two steps.

## Checks

`npm run typecheck`, `npm test` (2,445 passed, 3 skipped as before), `npm run build` and `npm run budget` pass. The Go half was not touched.

**Check does not pass** ([run](https://github.com/sir-flynn/to-good-wealth/actions/runs/53011613725), on c915130, the last commit before this report). Frontend, backend, infra and vulnerabilities do.
The two jobs that fail are the two that failed on `claude/town-changes`, in the same places:

- *Simulations:* `TestANormalRace/3_players`. Nothing here changes a rule.
- *Game:* `npm run smoke` gives up at `smoke.mjs:249`, waiting for "reached the flag" or "The last lap". So the end of a whole game, playing on and a rematch have not been seen in a
  browser with this branch. Leaving, a rematch and the end are covered by unit tests alone.
