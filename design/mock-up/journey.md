# The journey as a player lives it, and what it may cost

## 3. The experience

| Moment | What is seen | For whom | Seconds |
|---|---|---|---|
| Opening the page | Today's board, as fast as today; the finer globe swaps in later | Everybody | 0 waiting |
| Lobby, a dream that has been built | New button: **See where it is** | Whoever presses | 8 there, 5 home |
| Game starts | One look from the wide view, then down to play. Ends at a touch or the first roll | Everybody | 4 |
| Property or business bought | No globe. The camera goes to the owner's town, the building rises, the beacon falls | Owner; others for big moments | 3 to 6 |
| Hotel stake, first outing, moving into a hotel | The globe turns, evening falls, and down through it | The mover | 8, then 6 |
| Dream bought | Beacon on the plot, then the journey | The buyer | 2 + 8 |
| At a place | Drag to look round. **Back to the board** always there. Credits line | The traveller | 5, or as long as they like |
| Whenever they like | Press the globe: **Look round the world**. Lists this table's built places, **and always Gleneagles** | Anybody | - |
| After the last result | "See your dream once more" | Everybody | 8 |

**The journey, unchanged from the mock-up:** the globe turns while pins and labels fade (0.9 s) and the sky goes to clear dusk for that player only; then down by the approved path; point of light, halo, real windows; home the same way in 5 s, so the light swells again on leaving. The table's own hour returns in the last 2 s.

**Being needed (changed after review C5)**

| What happens during a journey | What the journey does |
|---|---|
| The player's own turn begins | Carries on. A panel and a **Your turn** button appear; it takes them home in 1.5 s. When the hold at the place ends it goes home at its usual 5 s |
| A question or vote that others wait on | Home in 1.5 s, panel already up |
| Under 30 s left of any clock of theirs | Home in 1.5 s |
| A press on the picture, or any key | Arrives at once, by a 0.4 s blend. Escape goes home |

A turn lasts 3 minutes, and 10 when no other person is at the table (`backend/internal/room/timings.go:41-42`, `turns.go:100-105`). A bot's turn takes about 6 s, so the old rule would have cut nearly every journey short in a small game.

**Limits:** at most five automatic journeys a game, never two within four rounds, never twice to one place. Setting: **by themselves, only when I ask, never**. An automatic journey starts only when nothing is asked, moving, open or being typed.

**Others** see the globe turn, a glow for 3 s and one line: "Bea has gone to Gleneagles". It says where, never why.

**When it cannot be shown**

| Case | Instead |
|---|---|
| Maps still arriving | The globe turns up to 2 s more, then the camera goes as deep as it has maps for and holds in focus |
| Place not built | No button. Today's globe |
| Reduced motion, data saver, no graphics card, lost graphics | **A still picture**, faded in over 0.6 s, about 60 to 150 KB. No maps are fetched |
| Drawing on the processor, but the player asks | "This may be slow here", then it flies. This real choice is also what the browser test uses |

**Grades of place**

| Grade | What stands there | Said on arrival |
|---|---|---|
| Replica | Modelled from photographs and surveys | "Modelled from photographs, maps and surveys. Not connected with or approved by this place" |
| Setting | True land, water, roads and outlines in warm stone with lit windows. Name in the game's own label, never on an invented front | "The real place; the buildings are ours" and the same line |
| Invented plot | Real countryside, chosen by us, then the game's own model | "An invented house in this part of the country" |

Every grade has point of light, halo, true ground and lit windows, scaled to its frontage. "Exact replica" is promised only of the first grade.

## 5. Numbers that matter

### Levels

Map detail follows the device, not the level: a laptop on Medium gets the approved maps.

| | Low | Phone, any level | Medium, laptop | High | Ultra |
|---|---|---|---|---|---|
| Maps | light 1,024 | light 1,024 | fine 2,048 | fine | fine |
| Dots moving, millions | 0.5 | 0.5 | 0.6 | 0.9 | 1.5 |
| Dots at rest, at most | 1.0 | 1.0 | 2.1 | 2.1 | 3.2 |
| Planet over the place, share of its width | .5 | .5 | .5 | .85 | .85 |
| Place triangles, moving / at rest | 120,000 | 200,000 | about 500,000 / 824,000 | 824,000 | 824,000 |
| Shadow | none | 1,024 | 2,048 | 2,048 | 3,072 |
| Point of light, halo, lit windows | yes | yes | yes | yes | yes |

**What gives way first on Medium, in order:** size of the planet picture at the join; trees more than 300 m from the building while moving; people, cars and garden detail beyond 650 m; dots. **Never:** the point of light, the halo, the terrain, windows, trees near the building.

### Graphics memory at its worst, the second join (worked out)

| MB | Phone | Medium, laptop | High | Ultra |
|---|---|---|---|---|
| Seven maps | 70 | 91 | 91 | 91 |
| Ground plans | 11 | 25 (squeezed; 101 plain) | 25 | 25 |
| Shadow | 8 | 34 | 34 | 76 |
| Place target | 27 to 36 | 76 | 76 | 115 |
| Planet target | 5 | 5 | 23 | 39 |
| Shapes and small pictures | 10 | 25 | 25 | 25 |
| **World in all** | **about 131 to 140** | **about 256** | **about 274** | **about 371** |
| The worst place as it is built, the one of mirrors | 139 | 256 | 279 | 415 |
| **Limit** | **140** | **260** | **280** | **420** ¹ |

¹ It was 350, which reckoned the shadow at 38 MB. A card keeps a colour beside each depth, so a picture of shadows of 3,072 dots takes 76, and every place at Ultra was over without anything of its own. The owner's side made it 420. The other columns had theirs at half as well, and now have them whole; their limits stand. The last line is less than the worst of every line together, as no place has them all at once.

This is on top of the board. Its own smoothed target at 1440 x 900 is already 73 MB at one dot a point and 164 MB at one and a half. Low has the phone's limit.

### Downloads

| | Light | Fine |
|---|---|---|
| Before the board is drawn | 0 | 0 |
| First journey | 2.6 MB | 6.0 MB |
| Next place, same country | 1.3 MB | 2.7 MB |
| Largest single file | 1.5 MB | 1.5 MB |
| Files for a first journey | about 8, not 36 | about 8 |

Prefetch at most one place ahead and 6 MB a turn (2.6 light). Cancel when the tab is hidden. After a failure wait 5, 30, then 120 s, then stop for the session.

### Speed

| Budget | Limit | Test |
|---|---|---|
| World or town requests before the board is drawn | 0 | whole-game browser test |
| Growth of the board's code | 15 KB gzipped | `tools/budget.mjs`, in CI |
| World code / town code | 120 / 90 KB gzipped | the same |
| Time to the board | no slower than the baseline by more than twice the spread found in step 1 | `tools/measure.mjs`, quiet laptop |
| Journey, Medium, this laptop, quiet | **Must:** 95% within 50 ms, none over 83 after setting off (the best flights of the mock-up). **Target:** 95% within 33 | `tools/journey/fly.mjs` |
| Journey, Low, old machine | 95% within 50 ms (target) | the same |
| Page held up while preparing | no task over 50 ms | long-task record |
| Memory | table above | unit test from sizes and formats, checked once on a real card |

CI has no graphics card. It tests counts, sizes, requests, errors and equality of pictures, **not smoothness**.

### Bundle

- The server refuses more than 500 MB unpacked (`infra/server/lib/bundle.sh:5`), and that script changes only when the server is replaced. **CI fails above 300 MB.**
- Dreams about 170 MB of maps and sites, give or take 40%, plus the 50 MB of today: 150 to 290 MB. All places, about 545 MB, would be refused, so they need the shared store (step 16).
- Hosting: 6 to 14 GB more a month at 200 games, of 100. A full server of 400 people making a first light journey is about 1 GB, fine about 2.4 GB, against an alarm at 3 GB an hour. Set new alarm levels from a measured full table before release; keep the daily one.

