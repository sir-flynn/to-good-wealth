# scene: the house, and changing level without a freeze, on the new table

Branch `claude/scene`, from `origin/claude/table-2`, with `life/house` (5ebe108d) and `life/level` (ccc0281d) joined in. All fifteen points are done. **Check is green on `5e6e6ba5` (its `headSha`) but for `TestEveryOtherRace`**, as known: 80.4% and 81.1% ([run 53140108544](https://github.com/sir-flynn/to-good-wealth/actions/runs/53140108544)). This report is the only thing after that commit.

## Three faults that nobody had named

**The walls of the house held nobody.** `houseReach` (`framing.ts:119`) divided by the length of the way to the camera where it had to multiply, so in the game it came to next to nothing. Its own test gave it an arrow of length 1, for which both are the same, and the tests of the camera asked the same wrong function. It is mended, and the test now gives it longer arrows too. The camera's own tests, which now ask for the true distance, still pass.

**WebKit, the engine of Safari, fell silent after the first press.** `life/level` builds a sound desk that plays to nobody at first, for Chrome, and says that other browsers pass over it. WebKit does not seem to: on the laptop's size the sound ran for 40 ms, stopped, and never came back. Those two commits came after the last Check of that branch, so nobody had seen it. Here `smoke:bots` failed for it twice out of twice, and has passed twice out of twice since only Chrome and Edge are given such a desk. Why it stops there I have not seen, as there is no WebKit on this machine. `smoke:bots` also says now which kind of desk was built. **No real iPhone or Mac was tried**: open the page there, press "Create a game" and listen.

**Pictures piled up behind a slow one.** While only one picture may wait, the backlog forgot it after 400 ms although the card was still drawing it, and the page then stood still for several at once. It now waits up to a second. On GitHub's slow machine, from Medium to Low, the longest time without an answer from the page went from 2.9 s to none that counts, and without a new picture from 3.1 to 1.0 s. `npm run levels` had failed there for that.

## The join

| | |
| --- | --- |
| 1. Parts of the house | `HOUSE_PARTS` has shell, roof, entrance, pool, terrace and garden. `buildHouse` goes through the same list, so the model kept as `house-<detail>` is the same whoever makes it |
| 2. Rooms of the last level | `Furnished` is keyed by what was made for it, so the next rooms come as new things beside the old ones and the understudy keeps its own. `rooms/lastLevel.test.tsx`, which fails without the key |
| 3. `tools/house/page.tsx` | Sets both levels |
| 4. `GameCanvas.tsx` | Has `data-level` and `data-stopped` |
| 5. A lost card | `hold(false)` says `drawn` only with a card. If that comes first, `LostContext` says it once the card is back, and not while the first picture is still held |
| 6. `framing.test.ts` | Has both |

`tools/house/views.ts` asked for insets in the old way. It now asks the table what it covers, so "play" and "look" are framed as in the new game.

## The level

| | Cure | Held by |
| --- | --- | --- |
| 7. Waits without an end | `patience.ts` is the one rule: not once the card has given up (also if it came back between two looks), nobody wants it, or the time is up. 20 s for the first picture, 60 s for a change, 15 s for one shader and for each entry of the queue. A shader that is never ready is given up by itself, and everything else is still handed over. A sky map that fails says so, and nobody waits for it. `rehearse` and `deleteLinked` had such waits too | `ShaderWarmth.test.tsx`, `compile.test.ts`, `meetShaders.test.ts`, and `npm run levels -- --stuck 30` in a browser |
| 8. An abandoned level | `compileFor` asks `wanted()` as the turn comes; `compileFinishing`, `useFineGlobe`, `usePrepared` and both places in the towns say so. Going back to the level on the canvas also no longer makes its things again first, which had kept the other one going meanwhile | `compile.test.ts`, `levels` |
| 9. `npm run levels` | Counts a picture that has stayed until now, wants one after each step, goes to High and back, and notes a shader deleted too soon. New: `--stuck`, `--names`, `--no-back` | itself |
| 10. `Studio.ts` | One way out for all, which gives the context back; asks in the loop; a card that gave up leads to names, not to blank pictures | `Studio.test.ts` |
| 11. The rest | Only what was prepared is welcomed, unless the time is up. Each watcher of the backlog has its own limit. `shapes` and `pictures` begin afresh with a card that is back. `LevelGate` logs | `ShaderWarmth.test.tsx`, `backlog.test.ts` |

In Chromium drawn in software, with a card imitated that takes 150 ms for each shader:

- From Medium to High and at once back: 16 shaders were still begun after the change of mind, now 11. High's last passes are no longer among them. What is left is the pass in hand, as the glow is one entry, and what Medium itself needs.
- One shader in 30 never ready, from Low to Medium: shown after 29 s (18 s without), and the picture stood still for 0.6 s at most. In my first version, which waited for everything together, that was 65 s and 3.1 s.

## The house

**12. Taking hold on the way.** The walls count for a hand only once the camera turns round the house. Before that the usual limits hold. Tested at three sizes, from close to a dream and to one side: the old code jumped by up to 4.4.

**13. Causeways behind the rooms.** The rooms are made in pieces: some points of light at a time, 50 ms at most before the worker looks who else waits. Whatever is made at once, causeways and dreams, goes first. So the wait is about 50 ms, where it was up to 1.4 s. Making them takes as long as before (0.21, 0.75 and 1.45 s), and rooms that nobody wants any more are now left off in the middle.

**14. The daylight.** Dots at Medium, 1366x768, by day:

| | Top of the pool | Its falling sheet | Building |
| --- | --- | --- | --- |
| From the seat | 2,000 | 3,000 | 21,000 |
| Pressed once | 41,000 | 24,000 | 168,000 |
| Close to | 106,000 | 56,000 | 329,000 |
| Over the pool | 272,000 | 80,000 | 188,000 |

What the daylight adds for each dot, in billionths of a second on this processor. Only the proportions mean anything:

| | Before | After |
| --- | --- | --- |
| Pool, close to | 16.0 | 11.8 |
| Pool, far off | 15.3 | 11.0 |
| Stone that lies flat | 5.4 | 4.9 |
| Walls | 4.1 | 4.1 |

So `throughWater` costs most for each dot, three times as much as stone. What changed in it: no loop for the steps, no joints worked out where tiles are finer than the picture, the way to the eye taken from three instead of worked out twice, two sums for the waves in place of two whole turns, and only the one edge of roof that lies over the pool.

**From the seat it is hardly anything**: 26,000 dots of a million. If the laptop is still at 24 ms there, the daylight is not why, and the rooms' triangles, drawn again for the shadows, would be the next place to look. Close to, it should be seen in the time.

**15.** `frontend/undefined/` is ignored.

## Looked at

Chromium only, drawn in software.

- **Before and after**, side by side at Low, Medium and High: [by day](scene/by-day.jpg) and [by night](scene/by-night.jpg). "Before" is the two branches joined and nothing else. 54 pictures from six places were compared by program. At dusk and at night no dot differs. By day and in the early evening seven dots in all differ by more than 8 of 255 (the most is 28), and no difference can be seen.
- **A real game** against a bot, with a name of 20 letters and less motion: the house pressed at 1366x768, brought close by wheel and turned to its side, where the camera stays outside; at 390x844 and 844x390 the whole bay and then the house, pressed by touch. Nothing was wrong.
- The keyboard was not tried by hand, as nothing it reaches has changed.

## Checks

| | |
| --- | --- |
| Types, build, budget, guard, owners | Pass here. The board is 419.0 KB of 461.7. No limit was raised |
| Tests of the page | All pass, in Check on the last commit. One of mine had a name that Windows could not tell from its neighbour's, which the repository's own test caught |
| `levels`, `resize`, `smoke`, `smoke:phones` | Pass here and in Check. `resize` and the two `smoke` ran here some commits before the last |
| `stage` | Passes in Check. Here it differs by 1 of 255 in some dots, and just the same on `table-2` without any of this: the Chromium on this machine is older than the one the repository asks for |
| Go | Not touched, so its tests ran in Check only |

Three tests were changed for what they stand on, not for what they ask: the sound of Chrome now says that it is Chrome, `compile.test.ts` has a clock of its own, and its card and that of `meetShaders.test.ts` can say whether they have given up.

## Left

- **A real graphics card.** The time of the daylight, the level change and the limits of 20 and 60 s have only been tried in software. The owner's laptop has the word.
- **From High on a very slow processor** the picture stood still for 11 s on GitHub's machine, which took 2.5 s for each picture there. That was before the cure of the backlog, and has not been measured since. `levels` goes through the same levels as before, which leaves that way out.
- **The limit of 60 s can be met honestly.** Here at 1600x1000, where the processor takes 0.7 s for each picture, Medium to Low took 73 to 77 s with the fetching, so it was shown when the time was up. The picture stood still for 0.9 s then.
- **When the rooms of the new level come after it is shown**, those of the last level stand in the new house for that moment, as on `life/house`.
- After a card has given up and come back, the first picture still makes everything at once.
- Firefox and WebKit by eye.
