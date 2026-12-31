# Journeys during play, and credits

Branch `claude/journeys-in-play`, from `life/world-towns`. The server is unchanged.

## What is done

- **When** (`frontend/src/scene/world/when.ts`). A dream or a hotel stake bought, a move into a hotel, and the first time out are each worth a journey, for whoever they happened to. At most five begin by themselves in a game, four rounds apart, and never two to one place. Each waits until its maps are at hand and nothing is asked, moving, open or being typed, and has passed after the next round.
- **On offer.** When a journey may not begin by itself, a button offers it. After the last result, "See your dream once more" is offered to whoever has one.
- **Coming home, in 1.5 seconds:** a question, a vote, a pause that is asked for, under 30 seconds left on a clock of theirs, Escape, or a press on the picture during a flight nobody asked for. Their turn does so too when another person waits.
- **Settings**, under "The real world": one switch for journeys that begin by themselves, one for every download of the world, and "Who made the maps". The privacy page says what the browser keeps. None of this shows in a build without maps.
- **Phones** fold the sheet before the globe is looked for.
- **Stills** for reduced motion, data saver and a lost graphics card, with no map fetched.
- **Without a graphics card** the player is told that it may be slow, and nothing is fetched until they agree.
- **Credits**, with the `Credits` component from the licences branch. The exact words are in the picture for the whole journey, nearest map first, with a button to the full list and its links. The list of places credits the globe on the board. Every place on the game's list of real places gets the line about not being connected or approved, unless its own words say so.

## Two places where the brief and `journey.md` differ

- **Their own turn.** The note lets the journey carry on; the brief brings them home. As built, it brings them home when another connected person is at the table. With only bots nobody waits, so it carries on, with a "Take your turn" button. Otherwise no journey against one bot would ever be whole.
- **Escape** goes home the quick way. "Back to the board" still shows the way home.

## How it was tested

- Unit tests, with a whole recorded game of 53 rounds between four bots (`game.json`), lived through as each player, among bots and among people. This is a model of the page's timing, not the page itself.
- What is offered is the same with everything about another player present and with nothing.
- `npm run world:journeys`, about a minute, now also in the game job: a whole journey against one bot; a vote, a turn, a clock and Escape each bringing somebody home; no map asked for when it is refused, with reduced motion, or in a build without maps. The first outing, the vote, the turn and the clock are put into the server's messages on their way to the page, and in the first two parts the bot's messages are held back.

### Check

`npm run typecheck`, `npm test` and `npm run build` pass in `frontend`, and so do the budget and the guard. **Check does not pass** (run 53006057285, on 8fc2336). Its backend, frontend, infra and vulnerabilities jobs do. The others:

- **Simulations**: `TestANormalRace` fails on the balance of the race. This branch changes no rule. A run of `life/world-towns` (53005296795) fails it with the same figures, such as 94.2% for whoever reaches the flag.
- **Game**: `npm run smoke` gives up waiting for "reached the flag" or "The last lap" on both screens. The same run of `life/world-towns` gives up at the same line. So the rest of that short game has not been tried with this branch. `world:trial` and `world:journeys` passed in the same job.

Neither was mended here, as both belong to the race.

## What was looked at

Drawn in software at 1366x768, 390x844 and 844x390, on the invented land with the names of real sources lent to it so that the credits had their true length.

| Looked at | How it looked |
| --- | --- |
| Flight and place | The credits hid the hotel on both phones. Now 4 lines upright and 3 sideways, moved through by a finger, and all of them at once on a laptop |
| Full list of credits | Readable at every size |
| Settings | Fits, scrolled to |
| Offer, in play and after the end | Clear of the move and of the results |
| Still | It covered the move on a sideways phone, and its way out was below the edge. Both mended. The words still have to be scrolled to there |

## Joining it

`life/world-towns` has moved on since this branch was cut, and the two conflict in four files: `frontend/README.md`, `scene/world/World.tsx`, `scene/world/WorldPanels.tsx` and `world/index.ts`. They were not joined here. Its `SeeWhere` button and its list with the player's own dream first go beside the offers here: whatever starts a flight should call `setOff` in `scene/world/setOff.ts`, which folds the sheet and keeps the journal right.

## What is left

- **Somebody qualified should read the credits line on a phone**, where the furthest maps' words are only seen by scrolling or in the full list.
- Only Gleneagles has been built, so it is the only place that can be flown to or has a still. Its still was drawn by the game on the invented land, with one odd bare tree. A better one can take its place.
- A dream at a real public place that is not on the game's list of places has to say in its own `told` that it is not connected. The page cannot know.
- "See where it is" in the lobby, the first look as a game starts, and telling the others where somebody has gone are not made.
- The way home takes 8 seconds, as the journey had it; the note says 5. A press on the picture during a flight that was asked for does not hurry it.
- Nothing was tried on a graphics card, on a real phone or with real maps.
