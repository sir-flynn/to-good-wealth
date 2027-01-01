# places-join-1: the kit, the maps and the first 17 places on the new table

Everything came over as files and fresh commits, never by a merge.

**Finished.** Check ran on the last commit with any code in it. 17 of its 18 jobs are green. The other is `TestEveryOtherRace`, at 80.4% and 81.1%, as known. Only this report came after.

## For the owner to decide

1. **Bring over the newer maps?** This had the maps as they were when the task was written. Newer ones settle nearly all of the table under "What the places still want". (Since done, in `places-join-2`.)
2. **This has to come to main as one new commit**, never by a merge.

## 1. The kit
Brought in against its merge base. The only clash was in `budget.mjs` and its test, where both sides had added lines: both are kept. None of the three old layouts came back.

## 2. The maps
The maps and the game had gone two ways at once, so I took the work of the maps alone, as git itself would in a merge. Of its 62 files I left out the rules, the deals, the help, the report and the tests of the judging.

- `sites.json` and `world.lock.json` equal those of the maps byte for byte.
- The reel was written anew by its own tool, and not by hand. Only pins changed in it.
- The seven clashes keep what both sides wanted: the kit's road colours with the maps' rule for lanes under a park, both new tests of the guard, and so on.

In `backend` and `docs/RULES.md` nothing else changed but `dreams.json`, and in that four pins changed.

## 3. The places
All 17, at the commits that the task names.

**`node tools/places/bring.mjs <id> <branch>`** brings a place over as files and lists what in it breaks a rule. It runs nothing of the place. It found, and I mended:

- `window` as a name in `claridge-s`, and in `equestrian-estate`, `ancient-cities` and `mediterranean-summer` too.
- Imports from `three/examples` in `vegas-modest` and `fund-the-cure`.
- Numbers with four decimals in both homes. One of them scatters Starbonne's trees, and rounding it moved every tree at Low, so it is written as a division that gives the same value.

**Words.** A private home now says: "An invented house, on ground that is only somewhere near: the land and its picture from the air are real, and all that is built on it, near and far, is made up." The credits say the same. Starbonne is "Near Bel Air, California". The cabin is out of the forest, and the town hall has the roof colours that its builder asked for. No place asked for other words in `dreams.json`.

**`founders-abroad`:** the real name stays in `near`. It is part of what each site's map is marked with, so taking it out would have that map made again. No visitor sees it: nothing in `src` reads it.

**Two faults that I found on the way**
- **The forest could not be opened at Low at all.** The kit now holds the sun down on leaves there, and this place had replaced that piece of the shader with its own. Mended, and every place's shaders are now tried with what each level adds to them. Without the mend the new test fails.
- **Seven places were too heavy on a full pack**, which is a rule newer than they are: see 4. An eighth, `aqualot`, failed on land without a shore, and no longer does.

## 4. Once and not seventeen times

| What | Done |
|---|---|
| `Solid` (three copies) | One in `kit/building/Solid.ts`. What only the harbour needs of it, boats upside down in the water, stays in its folder |
| `Clay` (`ancient-forest`, `founders-abroad`) | **Left.** They differ in what is seen: moss and uneven limbs in one, two thicknesses and other rounding in the other |
| `bake.ts` (`starbonne`, `vegas-modest`) | **Left.** Light falls off differently |
| `swell.ts` (`ocean-watch`, `race-crew`) | **Left.** Two different seas |
| `Figure.ts`, `sheets.ts` | There is one of each. The others with like names are different things. Ten places draw their own people, no two alike |

**Memory.** Ways and colours are now held in 16 bits, and the corners of a face once. That is a quarter to a third less for the shapes of a place, and brought all seven under the limit, which I did not move. The forest also leaves out the map's houses within 900 m, as nobody lives there.

**Download.** Three places were over the 40 KB for what is built, as the kit had fallen into a dozen small files beside each. What every place needs now comes with the worker. `npm run budget` also counts what a worker imports, which it had missed.

| Gzipped bytes | Page before | now | Built before | now |
|---|---|---|---|---|
| ancient-cities | 4,679 | 4,667 | 32,667 | 28,619 |
| ancient-forest | 8,074 | 8,082 | 19,575 | 19,119 |
| aqualot | 8,134 | 8,137 | 25,563 | 21,582 |
| claridge-s | 4,770 | 4,765 | 33,025 | 29,017 |
| equestrian-estate | 3,275 | 3,273 | 36,650 | 33,370 |
| film-festival | 6,176 | 6,180 | **43,049** | 38,469 |
| founders-abroad | 4,926 | 4,932 | **44,408** | 39,769 |
| fund-the-cure | 6,051 | 6,059 | 38,378 | 33,772 |
| mediterranean-summer | 7,993 | 7,993 | 30,200 | 28,003 |
| namesake-park | 3,544 | 3,543 | **43,597** | 39,007 |
| ocean-watch | 8,039 | 8,040 | 19,992 | 17,643 |
| race-crew | 7,824 | 7,823 | 13,242 | 13,114 |
| seven-wonders | 3,679 | 3,679 | 30,774 | 26,802 |
| starbonne | 7,238 | 7,253 | 31,988 | 28,022 |
| town-hall | 2,626 | 2,625 | 35,405 | 30,850 |
| vegas-modest | 7,180 | 7,185 | 30,124 | 25,570 |
| young-founders | 7,423 | 7,433 | 31,347 | 28,045 |
| The worker, for all of them | | | 44,456 | 48,918 |

**Plainly:** the page's part grew by 1 to 15 bytes in nine places, from the new mark and the rewritten numbers. The worker grew by 4.4 KB. Most places lost 3.3 to 4.6 KB of their own for it, and `race-crew`, `ancient-forest`, `ocean-watch` and `mediterranean-summer` less. Those four fetched the same files before, with the code that lays out every place's land, which this table does not count.

**Less movement.** The clock of a place is not wound for somebody who asked for less movement. Once nothing else has changed for 1.5 seconds the picture is left as it is, but for one every 1.5 seconds when the board is drawn under it, so that the card forgets neither. With tests. **Today no player can see this:** whoever asks for less movement is shown stills and never flies, and is brought home if they ask on the way. So it was tried by tests alone.

**See-through finishes** say so themselves with `loose(…)` in `kit/finishes/patch.ts`. Borrowed names are gone from seven places. In `ancient-cities` one of them had taken the place of the kit's lantern glass.

## 5. Proof

- Here: 4,014 tests, the types, the guard, the folders, the owners of files, the build and the budget pass. In Go only `TestEveryOtherRace` is red, at 80.4% and 81.1%, as known. I ran Go after the maps came in; nothing in `backend` has changed since.
- **Before and after:** all 110 views of the 17 places at Medium, all arrivals at Low, High and on an upright phone, and all views of Starbonne at Low. "Before" is each place as its builder left it, on the kit and maps of this branch. Compared dot by dot and then by eye. At Medium, Low and on a phone nothing differs that can be seen. The forest at Low has no "before", as it did not open.
- One thing changed on purpose: at High the cut fringe of the market in `young-founders` no longer darkens what is behind it (0.2% of the dots).
- **Flights in the game** to the town hall, Starbonne and Claridge's, on the invented land, there and home: all as they should be. `journeys.mjs` has `--place <id>` for it.
- **Check found one thing that the runs here had not:** `world:places` proves that every finish is drawn, and had counted on the plain villa at `vegas-modest` for a swimming pool. It now also draws `invisible-house`, which is still made from the map alone, and `founders-abroad`, whose neighbour has a pool.
- **One red run was older than this branch.** In WebKit at 844x390 the bot won its dream while the tool went through the sheets, and that news takes the room of the dream button. It had been found and mended in the tool elsewhere, and that is taken over here as it is.
- The studio no longer ends with a complaint about a file not found. It was the picture for the page's tab.

**Not done:** no true land and no graphics card, so nothing was timed. By day and turned all the way round was not drawn again.

**Seen in the flights:** on the way home from Claridge's the camera passes very close to the front of a house across the street. The way home is not kept clear of what a place has built. That was not mended here.

## What the places still want

**In the newer maps all of this is done, but for `near` of `founders-abroad` and the wider view of `claridge-s`, which was only a wish.** What follows is what was wanted when this was written: everything that its `sites.json` or `dreams.json` does not say yet. Places that are not here have all they asked for.

| Place | What | Now | Wanted |
|---|---|---|---|
| `mediterranean-summer` | position | | 97 m from there, in direction 212. The exact numbers are in its report |
| `film-festival` | position | | 47 m due east |
| `ocean-watch` | `look` | 331 | 333 |
| `race-crew` | `look` | 100 | 70 |
| | `width` | 25 | 40 |
| `fund-the-cure` | `look` | 322 | 331 |
| `young-founders` | `look` | 78 | 90 |
| | `width` | 50 | 60 |
| `namesake-park` | `width` | 80 | 95 |
| `ancient-cities` | `width` | 45 | 75 |
| | pin in `dreams.json` | over 2 km off | at the temple, where `sites.json` has it |
| `seven-wonders` | `width` | 28 | 25 |
| | pin in `dreams.json` | about 1 km off | at the Treasury, where `sites.json` has it |
| `vegas-modest` | `look` | 330 | 300 |
| `starbonne` | `look` | 300 | 330 |
| `founders-abroad` | `near` | the real name of the campus | out |
| `claridge-s` | `width` (may stay) | 60 | 80 |

## The private homes: what leans on the shape of the land

Both were built for made-up ground. Both lay their own ground round the house, and that part is safe anywhere.

| | `vegas-modest` | `starbonne` |
|---|---|---|
| Faces | `TURN` 60, which is a `look` of 300. The list here says 330, the newer one 300 | `TURN` 30, which is a `look` of 330. The list here says 300, the newer one 330 |
| Ground of its own | 32 m to either side, 30 behind, 52 in front, then 38 m to meet the true land | 33 m to either side, 36 behind, 46 in front, then 30 m |
| Would show a bank | where the land is steeper than the gentle fall it was drawn for, about 8% away behind the house | where it is not a steep hillside: it expects about 30% down in front, and a hill behind |
| The view that needs the land to fall away | `door` and `suite`, over the plain behind the house | `balcony` and `city`, over the plain before it |
| Laid far out over the land | the city from 1.7 to 14.3 km (`NEAR` in `far.ts`), mountains at 15 to 19 km | the city and a sea from 620 m to 11.5 km (`NEAR` in `city.ts`) |
| Would be wrong on hills there | lamps climb them; real mountains double ours | the same, and the sea lies on land |
| Stands on the true land as it lies | scrub to 420 m, rocks, the film crew | 24 neighbours, the drive, paths, brush, and a sheet of hill from 96 m out that lies 0.6 m over it |
| The sun | set by hand 8 degrees left of the middle (`SUN` in `far.ts`): turn the house and it has to move | goes down behind a ridge on the left, which has to be there |

## For whoever brings the next fifteen

Keep positions in degrees out of your report: eight of them and the guard refuses it. Bring one with `bring.mjs`, mend what it lists, then run `PLACE=<id> npx vitest run src/world/places/built` and draw it at **Low** as well. `founders-abroad` has 1.2 KB left of its 40, and `aqualot` 55 bytes of its 8 KB for the page.
