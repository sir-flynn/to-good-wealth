# The box at the stadium (stadium-box)

Built in `frontend/src/world/places/built/stadium-box/`, on `claude/place-stadium-box` from `origin/life/places`. Nothing outside that folder was touched, but for this report.

## What is there

- **Inside:** the striped pitch with its lines, goals with nets, benches, a match of 22 with its officials and a ball in the air; three tiers of red seats in 46 blocks, with stairs, 23 openings in every tier, two dark bands with light ribbons, lit boxes all round, and a box of honour in the north with its flights of steps; a roof with a cream inner edge, ribs, white struts with sky behind them, 92 clusters of lights and two screens that show a score in bars and dots.
- **The arch:** 41 pieces of true lattice, 315 m across and 133 high, leaning 22 degrees to the north, with nine tripods and their cables.
- **Our box:** twelve armchairs in two rows with a stair between, bronze rail, timber walls, pale slab with its strip of light, three lamps, a table with six pies, steam and tea. Eight people: at the left end of the front row two are on their feet, one grey-haired in a cap and a dark coat, the other with both hands on their head. Four are half risen and two are at the pies.
- **Outside:** the round wall with its great window, the deck, the steps, Olympic Way with trees, lamps and people, the bronze footballer, 17 blocks of flats, the arena, and the railway.
- **The crowd** is drawn on thin upright sheets, one along each row and others up the rake, so a full stadium costs 12,600 triangles at Medium. In the last rows beside the box there are people in the round, from Medium up. It moves a little with the clock, and stands still when the clock does.

Somebody who turns the camera goes round the front row at six metres: the ends, then the twelve seats and the pies from in front.

## Figures, on the stand-in

| Level | Triangles | Most | Shapes |
| --- | --- | --- | --- |
| Low | 89,450 | 90,000 | 6.8 MB |
| Phone | 134,542 | 165,000 | 9.6 MB |
| Medium | 397,782 | 420,000 | 14.8 MB |
| High, Ultra | 467,784 | 600,000 | 14.9 MB |

The phone's shapes are near their limit of 10 MB, which holds the pack as well: look there first on the true land. Of any one place, the page needs at most 4.5 KB gzipped (of 8) and the worker 19.8 KB (of 40). Nothing was timed on a graphics card.

## Checked

`npm test` (both halves), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. In the last round `buildCauseways.test.ts` failed once, while four other heavy jobs ran on the same machine. It passed before that, alone, and with its whole half of the tests afterwards. I did not keep what it said, so that it was the load is a guess. Check was not started, as the task asks.

Seen in a browser drawn in software: all views at Low, Medium and Ultra at dusk, at Medium and on an upright phone by day too, four at High, four at 844x390, and `--round` at Low and Medium. The browser was the machine's own Chromium, a little older than the one the project asks for. The game itself was not played through to this place, as it has no maps here. The way in was tried by standing the camera at seven spots worked out from `journey/path.ts`.

## Where it differs from the brief

- The brief counts the box from the pin (front edge at v 72) and the pitch from a centre spot at v 12. Together they would hang the box over the lower tier. I counted both from the centre spot, so the front edge is at v 84 and the eye at v 89.7. The arch's top is then 32 degrees up in place of 34, and more of the pitch is seen.
- The gap for our box is a whole block, 13.6 m wide in place of 12, so that the camera can turn in it. Over the box there is a club room behind glass.
- The eye looks almost due north (359) and not 353: at 353 a side wall of the gap stood in the picture.
- The screens, the plain banners and the club room are ours.
- Left out: the spire on its hill and the City far off, light shafts, reflections in the box's glass, and every seat in the round at Ultra, which draws the same shapes as High.

## The twenty poorest things

First round:
1. Floodlight fell on top of the roof and on the outer wall. The roof has sheets of its own now, and the light ends at the stands.
2. The crowd was purple noise. Darker coats, fuller and emptier blocks, and more red.
3. The walls of the gap were blank. They have glass, banners and a line of light.
4. The nearest neighbours were cut-outs. They are in the round from Medium up.
5. The arch threw striped shadows over the east stand. It throws none.
6. Streets were seen between the middle tier and the boxes, and beside our box. Both are closed.
7. The cables broke off in mid air. They are lit and a little thicker.
8. The underside of the roof was black. It is lighter, and its ribs are seen.
9. Plates, cloth and pies were burnt out. Less light, blue plates, and a crust with cuts in it.
10. The square before the steps was bare. It has planting, seats and a hedge along the deck.

Second round:
1. People in the crowd repeated in columns. They have a better run of chance.
2. Heads beside the box were pointed, and a quarter of them silver.
3. Raised arms had no hands.
4. Legs came through coats, and the table's legs through its cloth.
5. Players could hardly be seen. Brighter shirts, and a little larger.
6. On a phone the ground ended before the camera in the view down the walk.
7. On a phone a lamp post stood before the steps.
8. The square met the land in a jagged edge.
9. At Low the nearest trees on the walk showed their bare cores.
10. The struts at the two ends were a white scribble. They are grey, but see below.

## To change in the shared files

- `frontend/world/sites.json`, `stadium-box`: `"look": 180` to `"look": 0`, and `"width": 280` to `"width": 292`. The spot stays where it is: the building is set 3 m east and 12 m south of it.
- `told.ts` and `dreams.json`: nothing. "The box at the stadium", "Wembley, London" and the card's words fit what is seen.

## To be looked at on the true land

- `making.ts` takes the height of the streets from four spots about the stadium and sets the pitch 4 m under it and the deck 6 m over it. If the survey already has the deck, those spots are too high.
- The map's own stadium, its deck and ramps, and the blocks on both sides of the walk have to be gone. `clears` takes 205 m about the centre spot, a strip 68 m wide down the walk, the railway, and the footprints in `neighbours.ts`.
- The blocks of flats stand where the brief puts them or, for most, where I guessed from its words. Compare them with the map's and leave out ours where the map has better.
- The walk runs due north at u 0, and the railway due east at v 221.
- The trees of the map near the walk, and how many triangles Low has left.

## For others

`figures.ts` (people with elbows, knees, hats and scarves, and cushions), `bar` in `stage.ts` (a straight bar between any two points) and the finish `crowd` would do for other places: a racecourse, a film festival, an arena.

## What I am not content with

- The journey arrives from the south, so the camera goes through the outer wall and for a moment sees the stands from behind, with seats that hang in the air. Only a way in through the open roof would mend it, and that is in `journey/path.ts`.
- From the door one cannot come out to see the stadium from outside, as the camera stays within nine metres of the front row. The views from outside are drawn by the studio alone. The kit would need a second spot for a place to go to.
- At Low and on a phone the people beside the box are still cut-outs when one turns to them.
- At the far right of the arrival a few struts still lie one behind another beside the screen.
- By day the inside of the box is dark, since lamps are off then.
