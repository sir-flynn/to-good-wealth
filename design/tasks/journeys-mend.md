# journeys-mend: what the reviews of the journeys during play left to do

Branch `claude/journeys-mend`, from `origin/claude/journeys-in-play`. Page only. Check each point against the code first, and say so in the report if one turns out to be wrong. Give each of the first five a test that fails without the cure.

1. **A change of graphics level ends flying until the page is loaded again** (`World.tsx`): the effect's cleanup says that the graphics card is lost. Set `lost` only when the card really is, and find the globe and its destinations again after a change of level.
2. **A journey cut short is used up.** Count its beginning when it sets off, but mark the place as seen, and clear the moment, only on arrival or when a still is shown. Otherwise it is offered again.
3. **A rematch inherits the last game's journal**, so most rematches have no journey by themselves. Begin a new journal with each game.
4. **A lost connection is hidden while somebody is away**, so their turn can pass without their knowing. Call them home when the connection goes, and show the notice.
5. **Losing the camera loses the journey**: the wide view, a hand on the picture or a visit to a town each turn it away after its timer has gone. Keep the moment and try again. Anything that holds the camera counts as busy, so that a journey and a visit to a town wait for one another. Ignore a newer moment at a place that cannot be visited.
6. **Keyboard and screen reader:** a journey that begins by itself takes the focus and never gives it back. Give it back. Let focus or a press inside the panel hold the stay. Announce a still, and let Escape close it.
7. **Maps are fetched and the place is built before it is quiet, and held for minutes.** Begin after the first quiet second, only while the page is visible, and let go when it is hidden or after a few minutes.
8. **Refusing maps soon after a journey leaves them on the card.** Free them at once.
9. An open still must not live on into the results or the next game.
10. **What the browser tests claim:** measure how long coming home takes and hold it to about 1.5 seconds on the page's own clock; make "the game stood still" able to fail; add a change of level, reconnecting, a hidden tab, a lost card, maps that fail and a second journey.
11. **Privacy page:** the tab also remembers the game's code, the round, and places seen as a still. Say so, and keep the test of the words level with it.
12. **The stored journal** is trusted unchecked. Treat anything that has not the right shape as empty.
13. In `frontend/README.md`, `words.ts` and `WorldPanels.tsx`, places without the line about not being connected have "only their own words": say just that. The offer for a dream reads "See your dream", with no name.
14. Show the line about not being connected during the way in and the way out too, wherever the building is in view.
15. **Stills:** keep a list of the approved ones by SHA-256 in the guard, so that one made from real maps cannot come in unnoticed.
16. **Then join `origin/life/world-towns`**, which has moved on. `world/index.ts`: this branch's import and `destinationsAt`, the other's `spot`. `World.tsx`: this side, with `next` as `coming ?? (choosing ? likely(destinations, mine) : undefined)`. `WorldPanels.tsx`: this structure with its credits always in view, and `inOrder`, "Your dream", the labelled buttons and the `.about` wrapper from the other. `SeeWhere.tsx` joins without a conflict and is then wrong: it must call `setOff`, or nobody is brought home for others. Its button and the offer stand on one spot: show one. Keep the other's `toldOf`. Run `world:journeys`, `world:trial`, the guard and all tests on the joined code.
