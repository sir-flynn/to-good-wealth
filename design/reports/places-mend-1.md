# places-mend-1: the joined places after two reviews

Branch `claude/places`, from `claude/table`. The places came over as one new commit, after A1 and A2. No history came along.

**Finished.** [Check](https://github.com/sir-flynn/to-good-wealth/actions/runs/53126811663) ran on `e0e03d68c7828b0ed2cd73ce7808a0672bf82576`, the last commit with any code in it. 19 of its 20 jobs pass, two of them new. The other is `TestEveryOtherRace`, the one that may be red. Only this report came after.

`browsers (chromium)` needed a second run on that same commit. In the first, the game on phones waited a minute for the sheet of shares while somebody else's turn went on, and gave up. Nothing it uses was changed here but one sentence in the credits, and it passed twice on this machine. I take it for chance in `phoneGame.mjs`, and did not find the cause.

## For the owner to decide

1. **The limits of graphics memory are broken, now that everything is counted** (C7). `invisible-house` is over at every level, and at Ultra every place is. No limit was raised.
2. **`queensdown-house` still has a `look` of 30 in the list, and its house faces 300.** The list was not part of this task.

## A. Privacy

1. Done. The table of pins is gone. All of `design/` was searched for anything near a listed home: nothing else was there.
2. Done in all three files. The links to runs of Check went as well, as they name commits.
3. Done: `nearby.mjs`. It refuses a pair within 5 km of a listed home, in either order, with or without signs, with degrees and minutes, and with up to two numbers between. It says file and line. Tried on all 12,000 versions of text files on every branch: it finds the old table and our own lists, and nothing by mistake. **Not seen:** a pair in which neither number has two decimals, or a latitude without its longitude. Our own lists are judged by their ids, as before.
4. Done. The hook reads every commit that the remote has on no branch yet. "Elsewhere" stays a warning. Two things follow: a list that nobody can read stops a push too, and commits that are public already are not held against later work. On GitHub it still only warns on branches, apart from what is checked out.
5. Done, with the test.
6. Done: `git config tgw.unsaid <file>` or `TGW_UNSAID`. It searches files, their names, messages and tags. It reads whole files as they are pushed, so a name in an old line of a file that is touched stops the push as well. If the file is not there it says so in one line and goes on.
7. Done, in `npm test` and the studio. Silent where `CI` is set, and in a copy that is no clone.

## B. What is said to players

- **Queensdown House:** "An invented house on invented downs, somewhere near the real ones. Only from about two miles off are the land and its picture from the air real, and all that is built, near and far, is made up."
- **Starbonne** ends "… is made up, and so are the city and the sea in the distance", and **Vegas Modest** "… the city and the mountains in the distance".
- The credits say the same. `plain.test.ts` builds each home, measures how far its own ground reaches and what it lays beyond 3 km, and holds the words to that.
- Looked at in Chromium at 1366x768, 390x844 and 844x390, in "Look round the world" and "Map credits": it wraps well and nothing is cut.

## C. Engineering

1. **The lake's mirror** is drawn in the mirror step, before the corners are found. `still.ts` is gone.
2. **One way in the kit:** `createMirror(…, { lake: true })` and `mirrors(…)` on the finish; `unmirrored` and `loose` on parts; `behind` in `making.ts`. No names or patterns are left. It is not drawn behind the camera, nor from more than 1,200 m, and fades from 840 m on into the sky of the last picture. The clipping is in `light/clip.ts`, once.
3. **`clearway.mjs`** flies the real `plotPath` to the built place's own door, on a laptop and an upright phone. A hill stops the archive. What is built, or a fall steeper than 82 degrees, is only said. On the stand-in land all 33 places are clear. The camera climbs over nearly any hill by itself, so only a wall close behind the door stops it. **Not tried on a true pack**, as I had none.
4. **`path.ts`** takes the way that goes through least, and `through(…)` says how many metres that is. Tested with three towers.
5. **Budget:** what makes any place on its land, 32.1 KB of 35.3; the hotel at Gleneagles, 26.7 of 29.4.
6. **Odd land:** a full pack is tested for finite numbers at every level, and each place is built at Medium on a cliff, a flat and a hole. It found one fault: `ancient-forest` overflowed the stack on the hole. Mended in `kit/parts.ts`.
7. **Memory:** see below.
8. Three bare `.replace` are `patch` now. I found no others.
9. and 10. Done, with tests.
11. **Shared in the kit:** `noise.ts` (`smooth`, `clamp`, `mix`, `noise`, `rough`), `Mould.ts` (the one `shapes.ts` that two homes had alike) and `finishes/drawn.ts`. Every shape of all 33 places came out the same to the bit.
    - **Different things under one name, left as they are:** `shapes.ts` of `equestrian-estate` and `founders-abroad`; `rough` of `stadium-box`; `drawn` of `namesake-park`, `fund-the-cure`, `mediterranean-summer`, `ancient-cities`, `ancient-forest` and `year-of-jets`, which hand more on to their shaders.
    - **Left in the nine folders:** `smooth` in `alpine-winter` (`measures`, `noise`), `city-farm` (`ground`, `trodden`), `fairway-tour` (`links`), `film-festival` (`making`), `grandvenor-house` (`making`), `island-escape` (`land`, `mountain`) and `the-balmoral` (`measures`); all of `raise-the-roof/noise.ts`, which is the kit's word for word; `drawn` in `city-farm` and `childrens-library`. The noise of `alpine-winter` is another one.
12. **Every shader is made by a card in Check:** `npm run world:shaders`, in two halves of about six and a half minutes side by side. A shader that I broke on purpose failed it. It tries Low and High. What only Ultra has, the kit's water with a mirror and the largest panes of `invisible-house`, is not in it.

### Memory

The limits are those of `design/mock-up/journey.md`. To its figures for maps and targets I added what each place now says it takes, at 1440 by 900, with its corners. This is worked out, and not measured on a card.

| MB | Low | Phone | Medium | High | Ultra |
|---|---|---|---|---|---|
| Limit | 140 | 140 | 260 | 280 | 350 |
| The heaviest other place | 124 | 135 | 253 | 276 | **about 400** |
| `invisible-house` | **183** | **192** | **384** | **407** | **about 620** |

- **`invisible-house`** has three walls of mirror with room for 21, 47 or 84 MB each. A wall takes its share once it has been seen. Smaller pictures, or one picture for all three, would mend it, and would change how it looks.
- **Ultra** is over without any mirror: the shadows are counted at 76 MB, where the plan had 38.
- The kit's mirror takes 21 MB and not the 10 it said, as its depths were not counted.

## Proof

- **582 pictures** before and after: every view of all 33 places at Medium by both lights, and the arrivals at Low, High, Ultra and on an upright phone. 570 are the same to the dot. The other 12 are all of `lake-cabin`, and no dot of them differs by more than 27 of 255.
- **The lake at High**, the dock and the arrival: before, after, and the difference twenty times as strong. It is in the water, and small.

![The lake before, after, and what differs](places-mend-1/lake.jpg)

- **A flight in the game** to the lake and home, on a laptop and a phone both ways: as it should be. With `--place lake-cabin` the tool then stops in its part `spared`, and did so before this work: it asks for a still, and only Gleneagles has one. Without `--place` that part passes.
- Here: 4,445 tests, types, folders, guard (also with `--since origin/main`), build and budget pass. Nothing in `backend` was changed but what the places brought.

**Not done:** no true land and no graphics card, so nothing was timed. The lake's fade between 840 and 1,200 m is covered by tests, but I did not look at it in a still picture. The browser here was an older Chromium than the one the repository pins; Check used the right one.
