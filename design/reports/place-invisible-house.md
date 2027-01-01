# The mirrored house among its boulders

Built by hand in `frontend/src/world/places/built/invisible-house/`, and nothing outside that folder is touched. The house is invented: it is our own
model from the board, drawn out to its full length. No map, photograph or page about a house was used. It has been seen only on the stand-in land.

## What is there

- **The house.** A bar 42 m long with fourteen panes to a side, a dark line above and a pale one below. Its left half rests on a foot set back out of
  sight; its right end runs out free on three pairs of round columns, over boulders, into the flank of a great pile. Three panes of the front have
  slid away from a warm, furnished room: sofa, pictures, a tall bookcase, somebody in an armchair with a book, a hanging globe and a lamp, and a
  long pool at the back that is seen mostly as light on the ceiling. Behind it is a slit of rock. At the left end are a bedroom and a deck, and at
  the back is the front door, half open.
- **The glass** (`glass.ts`), which is the point of the place. At High and Ultra it draws the place a second time from behind the glass, cut to the part
  of the picture that the wall fills. At Low, on a phone and at Medium it keeps wide pictures of all that lies before the wall, with how far off each
  dot is, and follows every ray through those distances; so near stones and trees stand about where the true mirror has them. Each pane leans by a
  hair, so the picture breaks at every joint. The sun itself stands in one pane.
- **The land.** Granite blocks split along joints and stacked into heaps, up a hill to a broken skyline; sand with ripples, runnels, grit and stones; a
  path between small stones; Joshua trees, yucca, creosote, cholla, dry grass and buckwheat, all drawn blade by blade; a fallen trunk; heaps and trees
  behind whoever arrives, there for the glass to show.
- **The visitor** walks past the steps and looks the wrong way. Their double is in the pane beside the opening.
- **The light** is the card's sunrise: a morning in spring, sun 6 degrees up behind whoever arrives. A place can have only one hour, so the brief's
  dusk is not there.
- **Views:** `door`, `room`, `under`, `along`, `back`, `above`, and a `door` of its own for an upright phone.

## Figures, on the stand-in land

| | Triangles in all | Asked for at most | Shapes |
| --- | --- | --- | --- |
| Low | 86,000 | 90,000 | 1.9 MB |
| Phone | 112,000 | 165,000 | 2.2 MB |
| Medium | 412,000 | 420,000 | 6.9 MB |
| High and Ultra | 521,000 | 600,000 | 7.4 MB |

The page fetches 7.8 KB for it (of 8) and the worker 19.8 KB (of 40). These figures do not count the second drawing at High and Ultra, which draws less
than the first as it sees only what is before the glass.

Worked out and not measured, and not in the studio's own sum of pictures: the kept pictures of the front take about 12 MB on a phone and 34 MB at Medium;
those of the back and the end are made only when somebody first looks at them. A true mirror takes about 75 MB with what smooths its edges.

**Checked:** `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget`. It was also
opened at High and on a phone in the built page from the game's own server, on the invented land: no complaint from the card, the console or the security
policy. Check was not started, as the task asks. Everything was drawn in software: **how fast it is on a real graphics card is not known.**

Looked at: all views at Low, Medium, High and Ultra at 1366 by 768, and on a phone at 390 by 844 and 844 by 390; all views by day at Medium; turned all the
way round, far and near, at Medium. Reduced motion, the keyboard and long names belong to the page around a place and were not tried here.

## The twenty poorest things, and what became of them

First time:
1. The boulders were eggs. They are now worn blocks, split and stacked along joints.
2. Stone near by looked like dough. It has grain, pits, sheets that have come off, cracks and dark streaks.
3. The hill was a bare dune. It has heaps, rubble and scrub.
4. The glass showed little but sky. Trees and heaps now stand where it shows them.
5. The ranges in the glass were flat and grey. The haze was made thicker.
6. The visitor had no double. They were moved to where the glass can show both.
7. Pebbles in the sand broke up into dashes. They fade before they are too small.
8. Trunks were as smooth as clay. They have bark.
9. The middle of the foreground was empty. There are a path, stones, tufts and a fallen trunk.
10. Creosote had leaves like paper darts. They are small, and none stands right before a view.

Second time, beside `top-table`:
1. The dark line over the glass glared tan in the sun. It is matt and dark now.
2. The kept mirror was the wrong way round, left for right. Mended.
3. It showed giant plants that were not there. Rays that meet nothing now look beside whatever was in the way.
4. Twins of the near stones were cut off on one side. Each side of the opening has a picture of its own.
5. The sand at the foot of the glass was smeared. It has a plain colour there.
6. A hand could turn the camera into the ends of the house. It stays 35 m from the middle.
7. The sand had a pattern like cloth. Its grit is made in another way.
8. Sunlight ended in steps on the tops of stones. Its edge is soft.
9. Trunks and hill stones were striped like giraffes and pumpkins. The stripes are finer and fewer.
10. The upright phone saw mostly sand. It has a view of its own: room, sun in the glass, a tree's twin beside it.

## What has to change in the shared files

- `frontend/world/sites.json`, at `invisible-house`: `"look": 0` becomes `"look": 285`, and `"width": 60` becomes `"width": 70`. The spot may stay.
- `frontend/src/world/places/plain/told.ts` and `dreams.json`: nothing. The card already speaks of sunrise on the walls.

## To be looked at on the true land

- Within about 60 m the ground is shaped as the house needs it and runs out into the true land. Look for a step where the two meet, most of all behind the
  house and under its right end.
- The heaps follow the ground, but the skyline is theirs and the land's together. It should stand 10 to 14 degrees above the eye.
- What lies to the sunrise is in the glass: whether the true ranges are high enough to be seen there, and whether any hides the sun, which is 6 degrees up.
- The sand gives way to the picture from the air 48 to 66 m out. `look.land.base` in `making.ts` sets how well the two agree.
- Triangles at Low: there are 34,000 to spare under the limit of the tests.

## What I am not content with

- The kept mirror has ragged edges on near stones and blades, most of all at the back of the house. From the arrival it has to be looked for.
- Turned by 135 degrees, the great pile hides most of the house.
- Joshua trees at Low have few arms, and the far stones show their corners.
- The hand can no longer come as near as the 8 m of the brief, only 35 m from the middle. The view `room` stands close instead.
- No smaller mirror is chosen for a slow machine at High. If High proves slow, `'Kept'` in `glassFor` (`house.ts`) does for it too.

## For others

`glass.ts` would serve any place with a wall of mirror or still glass: give it a spot on the wall and the way it faces. `shapes.ts` and `plants.ts` have worn
granite and desert plants that the kit lacks.
