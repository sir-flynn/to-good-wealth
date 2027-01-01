# places-join-2: the last places on the new table

Everything came over as files and fresh commits, never by a merge.

**Finished.** Check ran on the last commit with any code in it: 17 of its 18 jobs pass. The other is `TestEveryOtherRace`, at 80.4% and 81.1%, the one that may be red.

**All 33 places are built by hand now**, the two under "Later" too, and no dream has a made place in place of a built one. A test holds that.

## For the owner to decide

1. **`queensdown-house` has a `look` of 30 in the finished list, and its house faces 300.** It should look as the house was built, and the other three do. Here whoever arrives looks towards 314, with the morning sun at their right hand, so 30 is most likely a slip. I left it, as the list has to equal that of the maps. The game does not read it for a place built by hand, but the maps were checked and made with it.
2. **This has to come to main as one new commit**, never by a merge.
3. **The sun at `year-of-jets`** is that of a June evening, though first light was asked for. Its builder says why in `place-year-of-jets-2.md`.

## 1. The places

All fifteen came over with `bring.mjs`, at the commits that the task names. Mended on the way:

- `window` as a name in `city-farm`, `raise-the-roof` and `queensdown-house`.
- Imports from `three/examples` in `invisible-house` and `finca-cortesin`.
- Numbers with four decimals in the three homes: written another way, with the same value. A whole turn is `Math.PI * 2` now.
- `queensdown-house` lost its own lines for less movement, and their test, as the clock of `places-join-1` does that.
- Finishes of `city-farm` and `queensdown-house` that borrowed names of the kit have names of their own, and say themselves that they are loose.

**Every place opens and is drawn at Low**, and at every other level.

**Words.** `raise-the-roof`: "The real place. The new roof is our own idea: the true church has none.", with the usual line that we are not connected with it. `grandvenor-house` no longer says "on ground that is only somewhere near", which was not true of it, but "at a spot that we made up". The credits say either. `alpine-winter` was called a plot already; its firs are 0.85 now, which changes nothing that is seen.

**The lake's mirror** (`lake-cabin/still.ts`) was left as it is. It goes with the finish that holds it, once, whether it was drawn or not; that is tested. After a lost graphics context the game lets go of a place in the same way. That was read in the code and not tried.

## The finished maps

All of the maps' own work is in, and `sites.json` and `world.lock.json` equal theirs byte for byte. Three files clashed: `dreams.json`, where I took the pins alone, the reel, which its tool wrote anew with nothing changed but pins, and one line of imports in the guard's test.

## 2. New in the kit

| What | For |
|---|---|
| `has: ['ground']` or `['sea']` in `making.ts` | a place that lays its own. `alpine-winter` (ground) and `aqualot` (sea) use it |
| `snow` in `look.town` | metres of snow on the map's roofs, in place of the wrapped `to.add` |
| `under(…)` beside `loose(…)` | a finish of one's own for a great sheet of ground or water |

**`island-escape` keeps the kit's sea.** Its lagoon is seen through, and what shines on the water is the kit's sheet below. Without that the water would look different. `ocean-watch` and `race-crew` draw both sheets with their own finish, and the harbour of `childrens-library` is smaller than the sea.

## 3. What is drawn first

The order is now one rule for every place, in `assemble.ts`, and no longer the order of names: what is built, then leaves and whatever has holes, then ground and water, then the sky. Within what is built, the order of names still counts.

One place is left out: `ancient-cities` lays fields and tracks that leave no depth, and with the rule they were painted over the feet of its trees. It keeps its own order, and so does any other place with such sheets.

Milliseconds for a picture in software at High, 683x384, while it moves, the best of eight runs:

| | Before | Now | Less |
|---|---|---|---|
| aqualot | 279 | 151 | 46% |
| childrens-library | 218 | 159 | 27% |
| stadium-box | 343 | 264 | 23% |
| the-balmoral | 286 | 232 | 19% |
| claridge-s | 301 | 251 | 17% |
| city-farm | 370 | 307 | 17% |
| grandvenor-house | 325 | 275 | 16% |
| queensdown-house | 376 | 320 | 15% |
| ancient-forest | 613 | 541 | 12% |
| alpine-winter | 235 | 216 | 8% |
| top-table | 273 | 255 | 7% |

Each was timed once, one after the other, on a quiet machine. The others were not timed. **A processor does not say what a card gains**; that has to be measured on one.

## 4. The way home

The camera is now lifted over whatever stands on its way, both there and home (`liftOver` in `journey/path.ts`): one gentle rise and fall, and nothing at all where it comes to rest or where nothing is in the way.

Before, on the stand-in land, it went through buildings on the way to `claridge-s`, `film-festival` and `namesake-park`, and on the way home from views turned by hand at eight more. Now a test flies each place from the arrival, from behind it and on an upright phone, and meets nothing that the place or its town has built.

- At `claridge-s` a house stands a few metres behind whoever arrives, so the camera rises nearly 20 m in the last half second, and as fast on leaving. It was drawn in the game and looks right in the pictures of the flight; **judge the speed on a card.**
- Three are not kept clear, as there is something over the camera: the roof of `stadium-box`, the crowns of `ancient-forest`, and the cliffs of `seven-wonders` when turned by hand.

## 5. Proof

- **Before and after:** all views of all 33 places at Medium by day and in their own hour, and all arrivals at Low, High, Ultra and on an upright phone: 582 pictures each. "Before" is each place as its builder left it, on the code of `places-join-1`. Compared dot by dot: nowhere do more than 0.02% of the dots differ by more than 12 of 255. I also looked at sheets of most of the fifteen.
- **Three flights in the game**, on the invented land, there and home: `claridge-s`, `childrens-library`, `lake-cabin`. All as they should be, with the panels on a laptop, upright and on its side.
- Here: 4,310 tests, the types, the folders, the guard, the build and the budget pass.
- In Go only `TestEveryOtherRace` is red, at 80.4% and 81.1%, as known. Nothing in `backend` was touched.
- In `backend` and `docs/RULES.md` only pins changed, of six dreams.
- The check that draws a sample of places failed in `places-join-1`, as places built by hand no longer draw what places from a pack did. The sample has eight places now. The kit's `lagoon` went from its list, because no place is made of it any more, and `snow` came in.

**Not done:** no true land and no graphics card. `--round` was not drawn again; the tests turn the camera. Long names, the keyboard and less movement were not looked at again, as no panel has changed.

**The studio on true land** ("Later") needed nothing: since `places-join-1` it takes the maps that the place's own file names, whoever they are called after, and `plugin.test.mjs` tests it. I had no true maps to try it with.

### Limits and download

Thousands of triangles and megabytes of shapes on a full pack, and gzipped bytes of what the page needs (at most 8,192) and of what is built (at most 40,960). Too much is in bold. No limit was moved. More of what every place needs comes with the worker now, which took the world from 107.4 to 113.3 KB of its 120.

| | Low (120, 10 MB) | Phone (200, 10) | Medium (500, 22) | High, Ultra (824, 22) | Page before | now | Built before | now |
|---|---|---|---|---|---|---|---|---|
| alpine-winter | 101, 4.7 | 146, 5.5 | 408, 14.7 | 408, 14.7 | 6,836 | 6,844 | 32,764 | 29,171 |
| childrens-library | 98, 5.5 | 168, 8.3 | 390, 18.0 | 390, 18.0 | 7,692 | 7,706 | **42,698** | 40,171 |
| city-farm | 109, 6.0 | 173, 7.5 | 463, 16.0 | 474, 16.4 | 8,157 | 8,161 | **45,929** | 39,674 |
| fairway-tour | 113, 6.7 | 153, 7.0 | 459, 16.7 | 613, 17.6 | 5,946 | 5,955 | 34,221 | 30,820 |
| finca-cortesin | 115, 5.0 | 147, 5.2 | 465, 14.1 | 465, 14.1 | 5,886 | 5,886 | 37,379 | 32,029 |
| grandvenor-house | 88, 3.0 | 131, 3.3 | 385, 5.2 | 386, 5.3 | 4,814 | 4,812 | 35,240 | 29,915 |
| invisible-house | 87, 1.9 | 120, 2.3 | 366, 6.8 | 399, 6.8 | 7,240 | 7,253 | 20,103 | 17,681 |
| island-escape | 119, 5.1 | 180, 5.4 | 474, 13.6 | 478, 13.6 | 7,940 | 7,940 | 26,811 | 21,730 |
| lake-cabin | 100, 3.5 | 142, 3.6 | 425, 10.8 | 455, 10.9 | 8,003 | 8,003 | 23,073 | 20,067 |
| photo-safari | 107, 4.0 | 175, 4.8 | 475, 13.9 | 577, 15.0 | 7,225 | 7,222 | 25,574 | 23,337 |
| queensdown-house | 88, 2.1 | 160, 2.4 | 390, 4.4 | 539, 4.7 | 7,904 | 7,917 | **41,995** | 36,673 |
| raise-the-roof | 99, 4.7 | 123, 5.3 | 407, 13.8 | 523, 15.1 | 6,249 | 6,249 | 30,240 | 25,172 |
| stadium-box | 110, 6.3 | 182, 8.3 | 464, 17.9 | 632, 21.1 | 7,691 | 7,697 | 36,279 | 35,081 |
| the-balmoral | 105, 6.4 | 122, 6.7 | 456, 17.3 | 529, 17.5 | 7,629 | 7,628 | 35,780 | 34,601 |
| year-of-jets | 116, 6.5 | 137, 6.9 | 428, 16.7 | 428, 16.7 | 8,169 | 8,168 | 36,281 | 30,979 |
| ancient-cities ¹ | 87, 2.4 | 136, 2.7 | 405, 5.2 | 577, 5.3 | 4,671 | 4,670 | 29,249 | 26,166 |
| ancient-forest ¹ | 94, 3.0 | 162, 4.8 | 456, 13.3 | 611, 17.7 | 8,082 | 8,090 | 19,158 | 19,134 |
| aqualot ¹ | 64, 1.4 | 102, 2.3 | 246, 3.6 | 246, 3.6 | 8,142 | 8,142 | 21,577 | 21,610 |
| claridge-s ¹ | 110, 7.2 | 118, 7.3 | 336, 17.2 | 485, 18.0 | 4,768 | 4,767 | 29,010 | 27,788 |
| equestrian-estate ¹ | 117, 5.6 | 159, 6.2 | 467, 16.4 | 544, 16.7 | 3,272 | 3,274 | 33,969 | 28,663 |
| film-festival ¹ | 110, 5.3 | 166, 6.3 | 483, 18.3 | 485, 18.4 | 6,183 | 6,181 | 39,085 | 32,448 |
| founders-abroad ¹ | 96, 4.9 | 136, 5.3 | 422, 14.6 | 464, 15.2 | 4,932 | 4,931 | 40,420 | 32,757 |
| fund-the-cure ¹ | 116, 5.9 | 130, 6.0 | 474, 15.4 | 475, 15.4 | 6,057 | 6,057 | 34,388 | 28,093 |
| mediterranean-summer ¹ | 108, 4.3 | 140, 4.5 | 455, 12.5 | 455, 12.5 | 7,994 | 7,991 | 27,993 | 27,986 |
| namesake-park ¹ | 106, 5.7 | 159, 5.9 | 438, 16.3 | 482, 17.2 | 3,545 | 3,544 | 39,649 | 33,314 |
| ocean-watch ¹ | 58, 1.5 | 67, 1.7 | 209, 5.1 | 211, 5.1 | 8,042 | 8,041 | 17,641 | 17,628 |
| race-crew ¹ | 59, 1.7 | 63, 1.8 | 214, 6.0 | 214, 6.0 | 7,823 | 7,825 | 13,120 | 13,136 |
| seven-wonders ¹ | 118, 4.6 | 166, 5.5 | 451, 14.5 | 562, 18.2 | 3,680 | 3,678 | 26,802 | 26,836 |
| starbonne ¹ | 88, 3.5 | 148, 4.7 | 401, 9.8 | 401, 9.8 | 7,253 | 7,254 | 28,674 | 25,547 |
| top-table ¹ | 118, 6.1 | 144, 6.3 | 413, 13.7 | 413, 13.7 | 1,582 | 1,582 | 26,781 | 20,498 |
| town-hall ¹ | 96, 5.9 | 116, 6.4 | 306, 15.5 | 306, 15.5 | 2,626 | 2,625 | 30,850 | 28,313 |
| vegas-modest ¹ | 87, 4.7 | 161, 5.8 | 384, 10.9 | 429, 11.1 | 7,186 | 7,185 | 25,544 | 21,786 |
| young-founders ¹ | 112, 7.1 | 129, 7.4 | 329, 18.2 | 329, 18.2 | 7,429 | 7,430 | 28,040 | 24,614 |

¹ one of the first seventeen or the White House.

`year-of-jets` has 24 bytes left for the page, `city-farm` 31, and `childrens-library` 789 for what is built.

## What the places still want

The finished list meets all wishes but these. Those of the first seventeen that `places-join-1.md` lists are met, but for `near` at `founders-abroad`.

| Place | What | Now | Wanted |
|---|---|---|---|
| `queensdown-house` | `look` | 30 | 300 |
| | `width` | 60 | 70 |
| `invisible-house` | `width` | 60 | 70 |
| `island-escape` | `look` (stays, as the task says) | 258 | 281 |
| | `width` | 60 | 120 |

`island-escape` is built with its mountain 3,600 m away in direction 281. If the summit truly lies towards 258 from the new spot, `OUT` and the distance in its `measures.ts` have to follow.

## The private homes: what leans on the shape of the land

| | `invisible-house` | `queensdown-house` | `grandvenor-house` |
|---|---|---|---|
| Faces | `TURN` 75, a `look` of 285, as the list says | `TURN` 60, a `look` of 300. The list says 30 | `turn` 45, a `look` of 315, as the list says |
| Ground of its own | to about 26 m, and meets the true land by 62 | all of it to 1,500 m, and meets the true land by 2,700 | level under house, court and lawn, and meets the true land 30 m beyond |
| Would show a bank | where the land is steep or rough within 60 m | between 1,500 and 2,700 m, if the true downs are much higher or lower | 20 to 50 m from the house, on a slope |
| Expects | a rocky hill behind the house and a valley that sinks away before it | nothing near; great smooth swells far off | a wooded ridge behind and a gentle fall in front, about 4% |
| Stands on the true land as it lies | the great piles of rock: their skyline was composed on the made-up hill (`HILL` in `land.ts`) | nothing within 1,500 m | the neighbours, the wood and its shade (30 cm over the ground, to a kilometre), and the far lane (16 cm over it) |
| The sun | goes by the day and the place, just over the ranges behind whoever arrives | set by hand, in `shown.ts`: turn the house and it has to move | set by hand, behind the house and to its left, as `LOW` in `shown.ts` |
