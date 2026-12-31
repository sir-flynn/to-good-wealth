# How a town grows, and what is seen of it

## 3. When a town becomes a city

### Weight of a block, 1 to 6

| Part | Weight |
|---|---|
| Card from the small deals | 1 |
| Card from the big deals, or the business kept from a turn of fame | 2 |
| Card from the good deals of The Good Life | 4 |
| Each level done up or grown (`level`) | +1 |
| A small or big deal that is growing or listed (`stage` 1 or 2) | +1 |
| Listed on the stock market (`stage` 2) | +1 more |

Held to 6. A hotel stake adds 1 to the town's total, four at most, but has no block.

Weight never uses money. Prices are multiplied on the way into The Good Life, and what a thing pays falls when it is run down, so either would make a building jump for no visible reason. It also gives nothing hidden away.

| Weight | What stands on the block |
|---|---|
| 0 | Orchard, meadow, allotment or boatyard, by character. Finished, never an empty pad |
| 1 | The owned building in a garden |
| 2 | One neighbour, a wall, a lamp |
| 3 | A street front from end to end |
| 4 | Front and sides round a yard. The owned building gains a storey or a wing |
| 5 | The back row too. The building has a roof feature: lantern, roof garden or clock |
| 6 | The full block. The building is one of the town's high points |

**Neighbours are plainly not the player's:** no player colour, no sign, never a label of ownership. Pressing one names the block's owned building. The help says: "Things you own have your colour on them. The rest moved in because of you."

### Rank of the town: the sum of the weights

| Rank | Weight | What it adds | Highest point |
|---|---|---|---|
| **Hamlet** | 0 to 3 | Home, old landmark, two or three old houses, jetty, a lane, one flag | 14 m |
| **Town** | 4 to 8 | The square is paved, market stalls, lamps along the water, a stone quay | 20 m |
| **City** | 9 to 17 | First public work, a second bridge or stair, a tram or launch, terraces along the front | 30 m |
| **Metropolis** | 18 and over | The great work, lights along the skyline, a second quay with a ferry | 38 m |

- The thresholds are fitted to the table above: nearly everybody has a town, most a city, and about a third a metropolis.
- The race rules give everybody two paying things at the start. Run the probe again when they are merged and move the thresholds if nearly all start as towns.
- A rank can fall after a sale (**M:** about once for every two players in a game). The last thing added goes first, quietly, with no camera and no message. "Your city is a town again" is never said.
- Race points and rank are separate. The town must not look like a second scoreboard, so no weight is ever printed.

### Six characters, six kinds of city

The six are the mock-up's (`world2\src\town\plans.js`). A city keeps its walls, roofs, trees and shoreline. It gets denser and taller, never smoother.

| Character | Old landmark | Town | City | Metropolis: the great work | How it rises |
|---|---|---|---|---|---|
| **Harbour** | Windmill, keep or crane | Fish market | Quay tram and customs house | Harbour arch with a light, over the basin | Tall painted fronts round the water |
| **Hill** | Keep | Stair and terrace | Funicular | Domed hall on the summit | Terraces climb; the hill does the work |
| **Canal** | Campanile | Second bridge | Arcaded water front | Glass-roofed galleria over a canal | Loggias and chimneys, four to six storeys |
| **Garden** | Bandstand, glasshouse | Pump room | Crescent and tram | Great palm house | Long curves of stone, mansard roofs |
| **Fishing** | Lighthouse | Net lofts, slipway | Boat hall and sea wall | Lifeboat pier with a pavilion at its end | Steep coloured gables stepping up from the shore |
| **Market** | Hall, church | Covered market | Corn exchange, tram loop | Guildhall with a tall clock | Stepped gables, narrow and close |

### Unique, and never grey boxes

- Three ground plans for each character exist (`world2\src\town\forms.js`). Ship **sixteen of each, 96 in all**, every one looked at by a person. The six at a table are of different characters.
- The seed also draws walls, roofs, house forms, shutters, trees and small life. What players own does the rest.
- House rules, tested where they can be: no more than six storeys; no flat roof without a garden, lantern, tank or washing; no blank wall longer than 8 m; no three neighbours with the same wall and height; no glass curtain walls; lights in between a third and two thirds of the windows; at least a fifth of every block is planting or open ground.
- Player colour stays on doors, awnings, signs and flags. Windows are always lamplight.

## 5. What happens to a building

| Event | Happening | What is seen | Seconds (T) | What stays |
|---|---|---|---|---|
| Bought | `deal-bought` | Ground laid, walls course by course with the bright edge, roof lands, lights, somebody waters the geraniums; beacon | First 5.2, then 3.2 | Building and its garden |
| With a snag | `deal-snag` | It arrives in full. Then a third of the lights go out and a bucket is put down | 1 | As "run down" |
| Works, proper | `works-started` | Scaffolding in the owner's cloth, skip, two builders | 1.5 | Until `works` ends. Lower windows stay lit |
| Works, cheap | the same, `cheap` | One ladder, one sheet, one man with a radio | 1.5 | The same |
| Works overrun | `works-overran` | A second skip, a pencil behind an ear | 1 | More scaffolding |
| Works stopped | `works-stopped` | Builders leave. Scaffolding neat, lamp on it | 1 | Lit and lived in, waiting |
| Works done | `works-done` | Sheets drop, new storey or wing shows, neighbours rise behind; beacon | 2.8 | Next weight |
| Business grows | `grown` | The building stretches a bay, a neighbour opens; beacon | 2.8 | Next weight |
| Floated | `floated` | A bell turret lands, bell swings, gilt on the name, bunting across the street; beacon | 3.5 | Turret, gilt, a small flag |
| Run down | `run-down` | A third of the lights go, paint pales, slates slip, weeds at the step | 1.2 | Ladder and bucket outside, so that it reads by shape as well as colour |
| Mended | `mended` | Slates back, lights on | 1.2 | As before |
| Sold | `sold` | Colour comes down, a van leaves, then the arrival plays backwards and an orchard comes up | 1.8 | Weight 0 |
| Closed | `closed` | Last customer out, sign taken in, lights go one by one, then as sold | 2.2 | Weight 0 |
| Fresh start | `fresh-start`, then each as `sold` | Lamps go out along the streets in plot order, buildings go together. Home, landmark and old houses stay and **the home lamp stays on** | 2.6 in all | A hamlet at dawn-pink |
| Harmed by a rival | `harmed` | Dust from next door on the washing | 1 | Nothing |
| Rank rises | worked out from before and after | The public work is built in the same visit, straight after its cause | +1.6 | Until the rank falls |

- **Repossession does not exist in the rules** (searched: nothing in the engine or content). Things are lost by sale, closure or a fresh start. If borrowing comes in the race (its step 8), use "sold" with the bank's van.
- **Nothing is ever boarded up:** no planks, no black windows in every opening, no demolition site. Trouble dims a building; it never kills it.
- Loss is quiet: no beacon, no sound of breaking, no shake.
- **The glint** the owner liked is kept: one passing highlight on glass or gilding as the camera's angle crosses it. It is worked out from the angle, so it costs nothing at rest and does not keep the drawing pace at 60.

## 6. Where the towns stand, and what is seen

- Use the mock-up's six places in a wide arc (`world2\src\town\places.js:6-10`). **M:** neighbouring centres are 14.2 to 17.9 units apart, and the nearest dream is 10.7 away.
- The island is **10 by 7.4 units and full size from the first turn**. A city grows inward and upward, never outward. That leaves at least 4 units of open water between towns and about 3 to the nearest dream plinth. Check again once lighthouse spits are drawn.
- Buildings cover at most 55% of a metropolis island. The square, the water and one long view to the sea stay open.
- **Each player sees their own town in the nearest place,** and the rest follow in turn order, as at a real table. The towns are the same on every screen; only the seat differs. Somebody watching sees them in street order.
- Fewer players means fewer islands. A leaver's island keeps its landmark and trees and goes to garden.

**From the seat** a town is about 150 to 250 pixels wide in a 1440 picture (read off still 01), and a storey about five. Shape and light must do the work:

1. **One crown, up to three shoulders, the rest body.** The crown is the old landmark, then the great work. Shoulders are blocks of weight 5 or 6. Everything else stays below two thirds of the crown.
2. Rank reads by outline and by light: a hamlet is a few windows, a town has a lit quay, a city a lit front, a metropolis a line of lamps over the roofs and doubled in the water.
3. Character reads by roof and ground: hill, basin, crescent, gables, lighthouse.
4. Whose it is: a flag in the owner's colour and their playing piece in stone at the quay. Never colour alone.
5. If the towns pull attention from the board, dim those nobody is looking at by 15%.

**Close to**, down to street height: signs that can be read, people, a cat, washing, the card's joke. A label gives the holding's name, its owner and the last thing that happened to it.

**On a phone** held upright the towns are mostly outside the usual picture. "Your town" and the short visits show them. A drawn outline of the skyline, made from the same description, sits by each player's name in the players' list.

**With no graphics card** the same drawn outline (plain SVG) is the town. It gains buildings as the real one does.

## 7. The camera

The server marks each move's most important event for everybody (1), "if the camera is free" (2) or "none" (3), once per move (`happenings.go:77-93`). **M:** with four players there are about 60 building events marked 1 in a game of 53 rounds, a little over one a round. Five seconds each would be five minutes of a game, so most must not take the camera.

| Whose, and what | Camera | Seconds (T) |
|---|---|---|
| Mine: first purchase, float, new rank | Full visit | 5 to 6 |
| Mine: any other purchase, growth or works done | Short visit | 3 to 3.5 |
| Mine: sold, closed, run down, works started | None; the change is seen from the seat | 1 to 2 |
| Mine: fresh start | Slow look back from the water | 4 |
| Another's: first purchase, float, good deal, new rank | Glide towards them, board still in the picture | 3 |
| Another's: anything else | None. Beacon over their town, lights change, one line of text | 2 |

**It never delays play:**
- No move, timer or card waits for it. The server does not know that it happens.
- It starts only when no card is open and no piece or dice are moving. It ends at once when a card opens, dice are thrown, the player's turn starts, or they touch the picture or a key.
- One visit may wait in line. A newer one replaces it, and the older change simply finishes at home.
- At most one visit to somebody else's town in each round. None while the player is typing or has a panel open.
- Two events in one move, such as a purchase that makes a city, share one visit.
- A setting: "Show me changes: all, only mine, none". Reduced motion means none: the change fades in where it stands, and a "See it" button jumps there.

**Seven angles**, taken in turn and never the same twice running: low from the water; along the street; over the square; from the home's doorstep; round the crown; from the roof opposite; back from the town with Queensdown House and the board behind. Each plan carries its seven vetted camera places for every block, so the camera never starts inside a tree.

**People did not know they could zoom.** After the first visit, the camera stops half way home once and says: "Pinch or scroll to look closer. This is your town." A "Your town" button stays in the picture, and pressing any town goes there.

**What others see:** the same towns, with the same things in them. They may visit any town at any time. Everything drawn is already in the public state. The town must never read `Mine`, and nothing in it may hint at a snag before purchase, a hidden tax bill or a letter.

## 8. The same town in every browser

**The seed.** At the start of each game the server adds `townSeed` to `State`, and `town` (the character) to each `Player`. Both come from a hash of the room code and the happenings counter, which already survives a rematch (`happenings.go:78-82`), so a rematch gets new towns. They must **not** use the game's own dice, or every simulation would change.

**One pure function:** `describeTown(seed, character, player) → Town`: plan, twelve blocks with recipe, weight and state, rank, public works, home, travel office. It takes no clock, no earlier state and no viewer. Everything drawn comes from it. Changes are the difference between two descriptions; happenings only choose timing and camera.

**Rules for sameness:**
- Every choice uses whole-number arithmetic from (seed, plot, recipe). Never `Math.random`, the order of buying, or the quality level.
- Quality removes detail; it never moves or swaps a building.
- Plot 12 and above goes to block `plot % 12` as a second building in its yard. The most seen was 10 (**M**), and the running start adds two.
- Plans are whole centimetres in files made and checked in advance.

**Tests:** the same state gives the same description in Node, Chromium, Firefox and WebKit; any order of buying and selling that ends in one state gives one town; selling one thing changes no other block; every card has a recipe; every plan has twelve reachable blocks and seven clear camera places for each.

## 9. Budgets for each level

**M today:** a mock-up town draws 26,600 to 50,000 triangles near and 11,400 to 20,300 far. One house block is 600 to 2,200 near and 190 to 490 far. Most of a town is ground, trees and rocks, so cut there first.

All below are targets (**T**):

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Triangles, a metropolis from the seat | 6,000 | 11,000 | 16,000 | 20,000 |
| All six at worst | 36,000 | 66,000 | 96,000 | 120,000 |
| The one being visited | 18,000 | 35,000 | 60,000 | 85,000 |
| Draw calls, all six at rest | 12 | 12 | 18 | 18 |
| Memory, six far and one near | 12 MB | 22 MB | 40 MB | 55 MB |
| Shade | Per corner | Per corner and one shadow map | Height picture, 12 steps | 23 steps |
| Reflection of the towns | None; painted light on the water | Simple | Yes, far form | Yes |
| Moving things | Beacon and change only | Boats, flags | People, tram, washing | All |
| The arrival | Block rises in one piece, then lights | Walls, roof, lights | In full | In full |

**Arriving without holding up the board:**
1. The board appears with no town code at all. The towns' code is a separate file: the mock-up's is 71 KB gzipped (**M**); aim for 90 KB with every recipe.
2. A soft outline of each island comes first, about 10 KB for all, so the sea is never empty and nothing pops.
3. Plans come next, only those of this table: about 8 KB each.
4. A worker makes the far forms: own town, then whoever is playing, then the rest. `worker-src 'self'` already allows it (`backend/internal/server/headers.go:13`).
5. Handing over to the graphics card: at most 1 MB in any one picture, and no main-thread task over 8 ms.
6. The near form is made when a visit is likely (a deal card opens, or the pointer rests on a town) and dropped after leaving. Low and phones keep one.

A change asks for full pace through `keepMoving('town')` (`frontend/src/scene/pace/leases.ts:14`) and lets go when it ends. Boats and flags alone run at the resting 30.

**If a limit is broken, cut in this order:** people, reflections of towns, bushes, back rows of neighbours. Never the owned buildings, the crown or the flag.

