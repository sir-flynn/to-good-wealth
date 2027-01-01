# place: one dream's place, built by hand

Somebody flies round the world to see their dream. The owner looked at the places that the game makes by itself and called them incomplete. What they want, in their words: "good scenery that is accurate, good property design, accurate lighting (depending on graphics levels)". Gleneagles was the first that they liked, and the White House (`top-table`) the second. Yours is to stand beside those two.

**Base:** `origin/life/places`. **Your branch:** `claude/place-<id>`. The id is in your prompt.

## Read first, whole
1. `docs/PLACES.md` on the base: how a place is built. Then the folder `frontend/src/world/places/built/top-table/`, the example.
2. Your brief: `design/places/<id>.md` on `origin/life/tasks`. Somebody looked up what the place is like, what is wrong with it today and where to stand. **The brief is from research and sums, and nobody has drawn it**: trust its facts, and try its cameras.
3. How the dream looks on the board and what it says: `frontend/src/models/dreams/` and `dreams.json`. What is built for the board stays the same thing here, at its full size, and far richer.

## What is different from the guide and from `RULES.md`
- There are briefs for places where somebody lives, too. Such a house is invented, and nothing in code, tests, notes or commits says where it is, whose it is, or what stands near it. Invent its measures, name no source for them, and give its land only a rough slope and a rough direction: no latitude, no longitude, no true street, water or neighbour.
- **You have no maps.** Build on `country.ts`, the stand-in land, as the brief tells of it. Somebody with the maps draws it on its true land later, so stand everything on `at(u, v)`.
- **`u` and `v` are counted from the spot that the brief wants**, also where it says that the spot has to move. Somebody else moves it.
- **Touch nothing outside your folder.** `sites.json`, `told.ts` and `dreams.json` are shared: write in the report, word for word, what has to change there (`look`, `width`, names, words). If the kit lacks something, make it in your own folder, and say in the report if others could use it.
- A folder holds only `.ts` files, which import only from `three` and from within `src/world/places`.
- **Leave room for the true land**, which is heavier than the stand-in: on the stand-in at most 90,000 triangles at Low, 165,000 on a phone, 420,000 at Medium and 600,000 at High and Ultra. High draws the scene twice. Names of finishes have to be right at every level: open the place at Low and on a phone too.
- **Do not start Check.** Some thirty people build at the same time, and GitHub's machines are few. Run here: `npm test`, `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget`.

## What the first judge learnt from the White House
- Faces show from one side only. Every overhang, parapet and roof needs its underside and its back, or a thin line floats in the air.
- Look straight at every front **by day** too. Pale columns before a pale wall pass every test and still vanish: put shade behind them.
- The map's own ground is never good enough in front. Wherever the hand can turn, build the kerb, the paving, the wall, the water's edge, the planting. Turn all the way round, near and far.
- What is nearest to the lens is seen first and gives a place away: flowers like torn paper, a car of flat planes, people like skittles, a tree's bare core. Keep them off, or make them well.
- At Low the sun is not held back by shadows: see that grass does not go brown and paving not red.
- The neighbours that everybody knows are part of the place.

## What was seen in the first places that came back
- The thing itself was excellent, and the town behind it was a crowd of equal boxes. **What is behind counts as much**: its true height, breadth, colour and roofs, in rows along its streets, with green between. Fewer and truer is better than many.
- Reflections with hard, pixelled edges and dotted lines. Reflections fade and break up softly.
- Trees that hung over a slope like birds. Stand everything on the ground you have drawn, and look at it from the side.
- By day greens were black and pale walls grey. The day must be as good as the dusk.
- It was called finished after twenty minutes. There is no hurry: another hour of looking and mending is what makes the difference.

## How to work
1. Write `measures.ts`. 2. Build the whole thing roughly and look at it from `door`. Is it known at once? If not, mend that before any detail. 3. Then the house or the thing itself, the near ground, the planting, the neighbours, the far land, the light. 4. Look after each step: studio, all views, day and dusk, `--round`. 5. When you think that it is done, put it beside `top-table` from the same studio, be a stranger to it, write down the ten poorest things in your pictures, and mend them. **Do this twice.** Say in the report what the twenty were.

It is finished when somebody who knows the place names it at once, at Low and on a phone as well, and nothing in any view is poorer than Gleneagles. Budgets are limits and not aims.

Commit and push often. Report in `design/reports/place-<id>.md`, last: what is there, the figures for each level, the twenty things, what is to change in the shared files, what is to be looked at on the true land, and what you are not content with. No pictures in the repository.
