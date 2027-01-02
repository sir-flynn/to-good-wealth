# A table in the sky: the contract
Once in a while somebody who is doing well is asked to dinner on a glass balcony, hung off the side of a skyscraper. The camera goes there with them.
Two people build it at the same time: **A** the rules, the protocol, the words and the page, **B** the scene. Section 6 says whose each file is. Where this and the code disagree, the code's habits win, and the report says so. The nearest thing to it is the knighthood: `honours.go`, and `scene/honours/`.
The city is invented and the guests are nobody. No real landmark, likeness, name, map or photograph is used, in code, words or pictures. The feeling is that of a great city seen from very high, in hazy, silvery late sun, with the game's plum, mauve, pink and lamplight in its shade.

## 1. Rules (`sky_dinner.go`)
**Dice.** `GiveDinners(rng)` hands the game dice of its own, as `GiveHonours` does, and `newRoom` calls it with a new generator. Without them nobody is ever asked. Nothing here draws from `g.rng`, calls `g.nextID()` before somebody accepts, or uses the dice of the honours. If everybody declines, every other card, roll and id is what it would have been.

**Whether there is one.** Drawn once in a game, the first time anybody could be asked, and told to nobody. In percent:

| | Two people or more | One person, with bots |
|---|---|---|
| Short | 12 | 12 |
| Normal | 27 | 35 |
| Long | 20 | 20 |

**Who.** In a game that has one, whoever *may be asked* as their own turn begins is, on the toss of a coin. So it is not always the first to do well. It comes once in a game for the whole table, also if they decline or let it lapse. Somebody may be asked who
- is in The Good Life, and has begun at least two turns there, this one included;
- has a reputation of 50 or more, and things they run (`p.empire()`) that pay £250,000 or more each payday. Stamps do not count: nearly everybody has three by then;
- is a person, and is there: as in `mayHear`, not away, in bed, still or resting. Not once the last lap is called, nor while the table plays on.

**Bots are never asked**, or in most games with bots the evening would go to somebody who cannot look at it. They lose next to nothing. In simulations bots play for people: `botDinner` then accepts 9 times in 10 and picks a seat evenly, with the dinner's dice. It is called beside `botHonour`.

**The invitation** is private. Nobody is told that it came, was declined or lapsed. Accepting costs nothing. `answerInvitation` (0 accept, 1 decline) needs no turn, like `answerHonour`. The page offers it on their own turn, before the roll.

**The table.** Accepting tells everybody one line, and opens one question with three seats. `answerDinner` takes one, also without a turn. So nobody waits: the dinner is eaten while the others play, and the turn clock knows nothing of it.

**Lapsing.** Either question lapses when its player rolls or flies on a *later* turn than the one it came up on, whoever makes that move for them, and when the last question of the game is asked (`closeDinner`, beside `closeHonours`). There is no penalty, and a kind line in `reply`. In the last lap an open one can still be answered.

**The seats.** Each telling has all three, in an order of its own. Sums are parts of the best payday (`p.Scale`), rounded to £1,000 and never under £1,000.

| Kind | What it is | Effect |
|---|---|---|
| `pay` | By the waiter. You see to the bill for ten before anybody can argue | pay 2%, and +1 to your name |
| `talk` | By somebody with an idea. It may come to something, or you are the one who talked shop | an even chance of 4%, or else -1 to your name |
| `listen` | By somebody quiet, who reads small print for pleasure | 1%, for certain |

- So it is a little money for a name, a gamble, or a sure small thing. No seat is best for everybody, and no words may say that one is. The answer to `pay` shows its price. The body of every telling says plainly that talk of business may go either way.
- `pay` is refused if they have less cash than that, and the page shows what is short. Cash goes through `p.pay`, and a name through `g.adjust`, with a line in `Fame.Past`.
- This is no part of How well you chose, and there is no stamp, no point and no line in the race for having been.

**The log.** On accepting, for all: `{name} has gone to dinner on the side of a skyscraper.` On taking a seat: for all only if their name moved, as the table is always told of that (`{name} paid for dinner for ten, and it has got about.` or `{name} talked business all through dinner, and it has got about.`), and otherwise for them alone with `logPrivately`. There is no `Happening` and no new card kind.

**The rest.** A rematch draws afresh in `Start`, while which telling is next outlives it, like the letters of `office`. What is open goes with a player who leaves, and the evening passes to nobody else. Whoever loses the line finds it open until it lapses. A table moves to a newer release only once its game is over, so nothing of this moves.

**What has to be measured** (`sky_dinner_balance_test.go`, with the tag `balance`, 400 games for each size from 2 to 6):
1. In normal games somebody is asked in 18 to 28%, with a table of people and with one person among bots. In short ones it is under 13%.
2. The winner is another than in the same game without it in at most 1 game in 30, for each length and size, with seats picked evenly. If it is more, take `pay` down to 1% first, then `talk` to 3%, and then the chance.
3. With everybody declining, the winner is never another.

Tried in a rough copy before this was written, 200 games each: a fit person turned up in 93 to 98% of normal games among 2, 4 and 6 people, and for one named player in 79, 53 and 51%. When somebody dined in every game, the winner changed in 0 to 9% of normal games and 2 to 16% of long ones, depending on the seat, so about 1 to 2 in 100 once it is rare. A reputation of +2 for paying was too much. That copy rounded sums to £5,000, so measure again.

Ordinary tests: who may be asked, and each thing that rules it out; once for the whole table; both lapses, also when played for; each seat; too little cash; the last lap and the last question; leaving and rematch; what others are sent in whole games; the same cards and rolls when declined (as `TestHonoursChangeNoOtherCardOrRoll`).

## 2. Protocol
Go (`types.go`), with the same in TypeScript (`net/protocol.ts`) under the same names:
```go
Dinner *DinnerNews `json:"dinner,omitempty"` // in Mine, and nowhere else

// DinnerNews is an invitation to a table in the sky, which the others hear of only if it is accepted.
type DinnerNews struct {
	Invitation *DinnerInvitation `json:"invitation,omitempty"` // until it is answered with "answerInvitation", or lapses
	Table      *DinnerTable      `json:"table,omitempty"`      // from then until "answerDinner", or until it lapses
	Reply      *DinnerReply      `json:"reply,omitempty"`      // what came of either, until their next turn begins
}
type DinnerInvitation struct {
	ID      string   `json:"id"` // "dinner-" and the number of the turn it came on. The same for the table that follows
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Answers []string `json:"answers"` // accept, decline
}
type DinnerTable struct {
	ID    string       `json:"id"`
	Title string       `json:"title"`
	Body  string       `json:"body"`
	Seats []DinnerSeat `json:"seats"` // always three
}
type DinnerSeat struct {
	Label string `json:"label"`
	Cost  int    `json:"cost,omitempty"` // what it takes for certain
}
type DinnerReply struct {
	ID   string `json:"id"`
	Kind string `json:"kind"` // declined, lapsed, missed or dined
	Text string `json:"text"`
	Cash int    `json:"cash,omitempty"` // below zero for what they paid
	Name int    `json:"name,omitempty"` // what it did to their reputation
}
```
Kinds of reply: `declined`; `lapsed`, the invitation ran out; `missed`, they went and took no seat; `dined`. The kind of a seat and its odds are never sent. `Mine` is copied, so copy the slices.

Actions, both with the `option` that is there already: `{ type: 'answerInvitation'; option: number }` and `{ type: 'answerDinner'; option: number }`. Two names, so that a second press on Accept can never take a seat. Add both to `dispatch.go` and to `apply`, in the part that does not wait for a turn.
```json
{"dinner":{"invitation":{"id":"dinner-41","title":"A card too thick to bend","body":"Dinner for ten, this evening, ...","answers":["Accept","Decline"]}}}
{"dinner":{"table":{"id":"dinner-41","title":"Three chairs are free","body":"...","seats":[{"label":"By the lady with the idea"},{"label":"By the waiter, to see to the bill","cost":9000},{"label":"By the man who reads small print"}]}}}
{"dinner":{"reply":{"id":"dinner-41","kind":"dined","text":"...","cash":-9000,"name":1}}}
```
`content/sky_dinner.json`:
```json
{ "answers": ["Accept", "Decline"], "declined": "...", "lapsed": "...", "missed": "...",
  "tellings": [{
    "title": "A card too thick to bend",
    "body": "Dinner for ten, this evening, on a balcony that somebody has hung off the side of a skyscraper. The floor is glass. The host would like your company, and suggests sensible shoes. There is nothing to pay and nothing to bring.",
    "table": { "title": "Three chairs are free", "body": "The soup has come up forty-one floors and is still hot. By the rail is a lady with an idea for a business, which may come to something, or may leave you as the one who talked shop. By the door the waiter is holding the bill behind his back. At the far end a man is reading the small print on the mineral water." },
    "seats": [
      { "kind": "talk", "label": "By the lady with the idea", "text": "You ...", "otherwise": "You ..." },
      { "kind": "pay", "label": "By the waiter, to see to the bill", "text": "..." },
      { "kind": "listen", "label": "By the man who reads small print", "text": "..." }] }] }
```
`otherwise` is only for `talk`, when it comes to nothing. Four tellings, which take turns, each about something else: this one; a toast that somebody has to give; a host who is late to their own dinner; and a wind that takes the napkins. Dry, warm and short: a body of at most 60 words, a text of at most 40, and figures only in fields. Titles and labels begin with a capital letter.

## 3. The page (`src/ui/dinner/`, all of it A's)
**The invitation** is a slip by the dice like the knighthood's letter: a `Decision` named `invitation`, in `BeforeRoll`, with a home in `HOMES` on `post`, rank `due`, and `hasCard`. Its card is a thick cream one with a bevelled gold edge and a deckled foot, drawn in CSS, with no picture to fetch. Under it are two outlined buttons of one size, and: "It brings no points. Close this, and it waits for you until you roll on your next turn. **Only you can see this.**" It plays `honour-letter` as it opens. As soon as `mine.dinner.invitation` is there, the page calls `prepareDinner()`.

**Setting off**, in `useDinner.ts`:
- Only a page that saw the invitation turn into a table sets off by itself. One that was opened since offers a button.
- Accepted with only bots at the table: at once. With another person there: when their own turn is over and nothing is open, moving or asked of them. Until then a line says "Your car comes when your turn is over." Use `isAtLeisure` and `callHome` in `scene/world/when.ts`.
- While the scene is made: "Your car is on its way." with Stay here. The game goes on meanwhile.
- Once away, `callHome` brings them back with `leaveDinner()`: when asked something, when their clock runs low, or when their turn comes and another person waits. So does a lost connection.

**While the table is open and they are not there**, on each turn of theirs before the roll, a `Decision` named `dinner` (on `passport`, rank `due`) deals the same words and three seats, with "Go up to the table" or "See a picture". Nobody has to go there to answer. The reply is a home like `reply` of the honours, and its sums show as on any outcome.

**At dinner** (`AtDinner.tsx`, a download of its own). `App` makes the table inert and hides it, as for a place, while `isAwayAtDinner`. Over the picture there are only these:
- The notices, and one paper bar at the foot with a status line: "Going up", "At the table", "Flying home to your game". It adds "It is your turn at the table." when so.
- At the stage `table`, the card: title, body, and three outlined buttons. Once answered, the reply and its sums in its place, and `satDown()` is called.
- "Back to the board", always there and always the first thing that Tab reaches. Before they have chosen it adds "You can still choose on your next turn."

| Window | The card |
|---|---|
| Laptop | At the left, 400 wide, its foot 26 from the bottom. The balcony has the rest |
| Upright | At the foot, 16 from each side, at most 46% of the height. The words scroll inside it, and the buttons stay |
| On its side | At the left, 300 wide, the whole height |

`AtDinner` reports what it covers with `setDinnerCover(insets)`, and B frames the picture beside it.

**Keyboard.** Escape: back to the board at once, at any stage. Enter, Space, or a press on the picture while going up: be at the table at once. Focus goes to Back to the board on leaving, to the title of the card when it comes, and back to where it was at the end (`useFocusBack`). No key answers by itself, and the card takes no press in its first 400 ms, so that a skip cannot choose.
**Screen reader.** The `aside` is "At dinner, away from the board", the card a labelled `region`, and the stage and the reply are in `role="status"`. On arriving, once: "You are at a table for ten on a glass balcony, high on the side of a tower. The city runs away below you to the water, in late sun."

**Less motion, no picture, or spared data** (`wayToDinner() === 'still'`): no flight and no download of the scene. The same card opens as a sheet (`Opened`) with the still `table` above it, and `city` in its place once answered. Nothing moves, fades or begins by itself.
**Others** read the line in the log, and nothing else. Their boards do not change.

## 4. The scene (`src/scene/skyDinner/`, all of it B's)
### What the page and the scene say to each other
`evening.ts`, small and without three.js, so that the first page can have it. **B writes it and `stills.ts` first and pushes them within the hour**, so that A can build on them. Until the scene is there, going anywhere ends in `failed`.
```ts
export type DinnerStage = 'making' | 'up' | 'table' | 'after' | 'home'
interface Evening { wanted: boolean; id: string | null; stage: DinnerStage | null; skip: boolean; hurry: boolean; failed: boolean; lost: boolean; cover: Insets | null }
export const useEvening: UseBoundStore<StoreApi<Evening>>
/** An invitation has come, so the scene may be fetched. Nothing is built or drawn. */
export function prepareDinner(): void
/** Takes this player there. False if it cannot be: see `wayToDinner`, or something has the camera. */
export function goToDinner(id: string): boolean
/** They are seated, and the reply is there to read: the last slow look, and then home by itself. */
export function satDown(): void
/** To be at the table at once. Only on the way up. */
export function skipToTable(): void
/** Home, at once, from any stage. While it is made: never mind. */
export function leaveDinner(): void
/** What the page has over the picture, which is framed beside it. */
export function setDinnerCover(cover: Insets | null): void
export const isAwayAtDinner: (evening: Evening) => boolean // from 'up' to 'home'
export const wayToDinner: () => 'fly' | 'still'
```
- **A starts it, B ends it.** Only B moves `stage`. It is back at `null`, with `id` null, in the same picture in which the board is drawn again. `failed` stays until the next `goToDinner`. Every function may be called twice, or too late, without harm.
- `wayToDinner` is `still` with reduced motion, `savesData()`, no picture (`useBoard.picture === 'failed'`), a processor that draws by itself (`drawsInSoftware()`), or `lost`.
- `stills.ts`: `export const DINNER_STILLS: Record<'table' | 'city', { address: string; alt: string }>`. `address` is empty until the picture is there, and A then leaves it out.

### How it stands in the board
`GameCanvas` mounts one line, `{playing && <SkyDinner />}`. That is a `useFetched` or `spare` which fetches `Dinner.tsx` at `wanted`. `Dinner` then does all of it:
1. Asks `director` for `{ kind: 'dinner' }`, `'asked'`. This is a new subject in `director.ts` that counts as away (`isAway`), so that no journey, town or dream takes the camera meanwhile. If it is overruled, it goes home at once. A table that waits on them still wins.
2. Builds with the board in view: geometry in pieces of under 8 ms, then `compileFor`. `giveWay` and `holdJudgement` are held while it does, and given back after.
3. Takes the `stage` with an act that draws its own `Scene` with its own `PerspectiveCamera`. The board's camera is never touched, so `loan` is not needed. The act does not call `drawBoard` but under the veil, so the board's mirror, shadows and sky light rest.
4. Tells `useMoving('dinner')` while anything moves. Above Low it has a finish of its own from `fetched.compose`, kept to the size of the canvas and disposed with the scene. Low draws straight to the canvas.

### The shots, in seconds
Metres, with y up. The middle of the balcony's floor is the origin, 300 above the streets. The city runs towards -z, and the tower stands at +x.

| At | Stage | What is seen |
|---|---|---|
| 0 to 1.2 | `up` | A plum veil closes over the board by 0.6 and opens on the foot of the tower |
| 1.2 to 8 | `up` | Up the corner of the tower, past lit floors: desks, a cleaner, somebody dancing alone. They pass quicker and then slower. The city opens at the left |
| 8 to 13 | `up` | Over the rail, and round to the famous view, where it settles without a bump |
| 13 on | `table` | Holds until `satDown()`. It breathes by 0.25 m at most, and after 90 s comes to rest and lets the page idle |
| +9 | `after` | A slow drift over the cloth and the dried flowers, then out past the rail until only the city is left |
| +1.6 | `home` | The camera lifts, the veil closes, and the board is there |

That is about 24 seconds and the choosing. `leaveDinner` from anywhere: the veil alone, 0.6 s. `skipToTable`: the same veil, and it opens on the table. Motion comes from one pure function of time, `shotAt(seconds)` in `plan.ts`, with a test that it never jumps.

**The famous view.** From about [1, 7.5, 12] towards [0, 1, -6], with a lens of 55, so that it slants down 20 degrees and the horizon is still in the top sixth. Upright: from about [0.5, 10, 15], a lens of 62. The table is always clear of `cover`, by shifting the picture (`setViewOffset`). B may move all of these for a better picture, but the table stays in the lower middle and the far water in view.

### What is in it
- **The balcony**, 9 by 9: clear glass for the floor and for walls 1.1 high, slim polished brass rails and corner posts, and three brass and glass steps to a door in the tower at the right.
- **The table**, 3.6 by 3.6: a heavy white cloth in real folds down to the floor; ten places with plates of food, glasses and a small lamp; low loose dried flowers in the middle; delicate metal chairs.
- **Nine guests**, in dark suits, white shirts and muted ties, one of them in shirt sleeves. They lean in and talk, and a head turns now and then. Their faces are as plain as those of the kit's people, and none is like anybody. The tenth chair is free: it is the player's.
- **The city**: avenues running to one point; a wedge-shaped corner building beside a green square of trees; a slender pale tower with a gilded cap at the left; thousands of roofs going into blue haze; a knot of tall towers at the far tip, with bright water round it. All are our own shapes: none has the outline, crown or place of a real building, and no street plan is copied.
- **The light**: one fixed hour, whatever the sky over the board. A low silver-gold sun ahead and to the right with long shadows towards us, a bright rim on glass, brass and shoulders, plum in the shade, pink at the horizon, and lamplight on the cloth.

### What each level draws, at most
| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Triangles in a picture, shadows included | 60,000 | 170,000 | 280,000 | 360,000 |
| Draw calls, shadows included | 40 | 70 | 100 | 120 |
| Roofs, in instances | 900 | 2,500 | 4,500 | 6,000 |
| Shadows | dark patches under things | one map, 1024, balcony only | 2048 | 4096 |
| Glass | one clear sheet | sheen at the edges | the sky in it | the sky and the table in it |
| Guests | still | lean and turn | and glasses raised | and glasses raised |
| Textures, on the card | 4 MB | 12 MB | 24 MB | 40 MB |

- All textures are made on the page, and no model, picture or font is fetched but for the two stills. Glass is drawn without `transmission`, which draws the scene twice.
- On a phone, and where `useDots.kept` is under 1, a level draws no more than Medium. Going down a level meanwhile changes nothing until they are home.
- **Download, gzipped**, in lines of their own in `tools/budget.mjs`: `A table in the sky` from `src/scene/skyDinner/Dinner.tsx`, at most 26 KB; `The words of the dinner` from `src/ui/dinner/AtDinner.tsx`, at most 5 KB. The board may grow by 0.3 KB for its one line. If there is no room for that, B moves `BOARD_WAS` by what it is, in a commit that says so.
- The stills are `stills/table.webp` and `stills/city.webp`, 1280 by 720, at most 90 KB each, drawn by this scene itself on High. They still read when cut to 4:5. If `npm run world:guard` wants them approved, add their SHA-256 to `APPROVED`.

### When something goes wrong
| | |
|---|---|
| Not made within 15 s, or it cannot be made | `stage` null and `failed`. The page says "The lift is out of order, so here is a picture." and goes on as for `still` |
| The context is lost, or drawing throws (`dropped`) | Home at once without a veil, `lost`, and nothing of it is used again. `LostContext` looks after the board as always |
| The game ends, or the canvas goes | Home at once |
| The page is hidden | Time stands still, and goes on where it was |
| Home | Every geometry, material, texture, target and pass is disposed in the next idle moment, and `wanted` is false. A test counts `gl.info.memory` before and after: the same |

## 5. Sound (`audio/director/dinner.ts`, called from `direct.ts`, B's)
Only what the game has. The layers take the place of those of `layersFor` while `isAwayAtDinner`. The music goes on as it is, and nobody claps.

| Stage | Layers | Once |
|---|---|---|
| `up` | `amb-wind-high` 0.7, `amb-city-night` 0.5 | `camera-move` as it begins |
| `table`, `after` | `amb-restaurant` 0.55, `amb-city-night` 0.35, `amb-wind-high` 0.2 | `visit-restaurant` on arriving: a cloche lifted off a plate |
| `home` | the board's own again | `camera-move` |

Worth making later, and nothing waits for them: **1.** `dinner-glasses`, a few thin glasses touched in the open air, 2 s. **2.** `amb-dinner-sky`, ten people talking low in the open with the wind round a tall building, 30 s, in a loop. **3.** `dinner-lift`, a quick lift slowing to a stop, and its doors, 3 s.

## 6. Who owns what
Nobody changes a file of the other, or one that is in neither list, without asking. Both commit their own paths only.

**A**
- `backend/internal/game/`: `sky_dinner.go`, `sky_dinner_test.go`, `sky_dinner_balance_test.go`, `content/sky_dinner.json`, and lines in `types.go`, `content.go`, `game.go`, `setup.go`, `turn.go`, `roll.go`, `hobby.go` (for `fly`), `closing.go`, `mine.go`, `bot.go`, `helpers_test.go`, `simulation_test.go`, `race_play_test.go` (a field `dinners`, off unless set, so that no other measured figure moves), `public_test.go`, `invariants_test.go`.
- `backend/internal/room/room.go`, `backend/internal/server/dispatch.go`.
- `frontend/src/net/protocol.ts`, `frontend/src/App.tsx` (the inert table, and `AtDinner`), `frontend/src/ui/**`, `frontend/src/scene/town/secrets.test.ts`.
- `frontend/tools/table/**`, `frontend/tools/names.mjs`, and `design/table/owners.mjs`: a line for `src/ui/dinner/**`, or Check fails.
- `docs/RULES.md` ("A table in the sky", after "Honours", and a line in "What everybody is told"), and the help in `ui/help/content.ts`. The help says that it exists and that it is rare, and not how it is decided. `design/reports/sky-dinner-rules.md`.

**B**
- `frontend/src/scene/skyDinner/**`, `frontend/src/scene/GameCanvas.tsx`, `frontend/src/scene/camera/director.ts` and `director.test.ts`.
- `frontend/src/audio/director/dinner.ts`, `dinner.test.ts` and `direct.ts`.
- `frontend/tools/budget.mjs`, `frontend/tools/budget.test.mjs`, `frontend/tools/world/guard.mjs`, and a page to look at the scene by itself: `frontend/tools/skyDinner.mjs` and `frontend/tools/skyDinner/**`, with its line in `frontend/package.json`. It draws any second of the shots, at any level and size, so that nobody needs a game to see it. `design/reports/sky-dinner-scene.md`.

**In this order.** 1. B pushes `evening.ts` and `stills.ts`; A pushes the types, the actions and `content/sky_dinner.json`. 2. Each builds alone: A plays the stages by setting `useEvening` by hand, and B uses the page of its own. 3. Joined: one whole dinner on a laptop, upright and on its side, by keyboard, with less motion, and with the context lost at the table. Then both reviews, as for every batch of work.
