# place-year-of-jets: a private airfield on a morning in May

Branch `claude/place-year-of-jets`, from `origin/life/places`. Everything is in `frontend/src/world/places/built/year-of-jets/`, and nothing outside it was touched but this report. All of it was seen on the stand-in land only.

## What is there
- **The jet**, from the board's own lines at full size: windscreen in three panes a side, eight lit ovals, fans with blades, plum tail with a paler sweep, the door let down as steps with a lamp on each. Five others stand about the field from Medium up (three before the newer hangar), one under a cover in the first bay, and a silver one on a stand at the roundabout.
- **Round it**: you on the steps, a pilot, an attendant, a mechanic, a driver, somebody from the terminal; three cases, a runner, a fuel truck with its hose out, a tug, cones. Low has the first three people, a phone all six.
- **Lunch**: the deck, two armchairs, a laid table, a lamp, a planter and a globe.
- **The hangars**: two rows of three arches, each under one skin that rolls on over the offices between, with girders, stepped doors, and the first bay open with a workshop in it. Across the field the newer hangar of milky glass.
- **The terminal**: two wings at a blunt angle, shingles laid as diamonds, two long slots, clear glass below with a lounge, a white stair, a canopy, glazed ends and a roof with lights.
- **The field**: wet concrete, yellow lines, rubber, blue lamps, taxiway, runway, pond, long grass, mist, tower, fence, car park, roads, trees, woods far off.
- **The wet ground** mirrors jet, arches and terminal at every level. This is worked out in the ground's own finish (`wet.ts`) from a few simple shapes.

Views: `door`, `steps`, `lunch`, `arches`, `terminal`, `hall`, `tower`, `above`, each with one of its own for an upright phone.

## What differs from the brief
- **The arrival.** From the brief's spot only the end of the first arch is in the picture. The camera stands 56 m off and looks more to the west, so that arch, jet and terminal are seen together.
- The upright phone's arrival has the jet under the terminal's wing, as the brief says, but no arches. Those are in `arches`.
- **No dusk.** A place has one hour, so there is only the morning.
- Ultra has no true mirror in the concrete (the kit mirrors only its own waters), and no sun through the windows. The mist moves at every level.
- The bay's doors, the roads, the car park and the back of the terminal are our own guesses.

## Figures, on the stand-in
| | Triangles | Limit in the task | Shapes |
| --- | --- | --- | --- |
| Low | 80,670 | 90,000 | 7.5 MB |
| Phone | 99,544 | 165,000 | 7.9 MB |
| Medium | 352,617 | 420,000 | 18.9 MB |
| High, Ultra | 352,617 | 600,000 | 18.9 MB |

Shapes may be 22 MB, and the true land comes on top of these 18.9: look there first. `npm test` (3,168 passed, 5 skipped), `npm run typecheck`, `npm run world:guard`, `npm run build -- --manifest` and `npm run budget` pass. The heaviest of all places needs 5.6 KB of 8 for the page and 24.2 KB of 40 for the worker. Check was not started, as the task says.

**No pace was measured**: there was no graphics card. The wet ground fills half the picture and its shader is the dearest thing here. Time it first, at Low and on a phone.

## What was looked at
In Chromium, drawn in software: all eight views by morning at Low, Medium, High, Ultra and on a phone upright (390x844) and on its side (844x390), though of Medium and High I looked through only some of the last set; by day at Medium; `--round` far and near at Medium and Low; the back of the field from the air. After the last change, to the camera of `tower`, only that view was drawn again, at Medium and upright.

`top-table` was drawn in the same studio at the beginning and kept in mind as the measure; it was not laid beside the last pictures. Gleneagles needs maps and could not be drawn. I had no photographs, only the brief. The game itself was not run, so touch, keyboard and reduced motion were not tried here.

## The twenty poorest things
First round:
1. The doors of the second row stood before the open bay and shut it. Put right.
2. The windscreen was three crooked patches. It has one level edge now.
3. The hangars had curtained house windows. Bands of dark glass now.
4. Corners of the inner walls came through the roof as pale triangles. Gone.
5. The first bay was flat and blue. Warmer, with a shining floor, a stand, benches, an engine.
6. From behind, half the picture was bare roof. Rooflights, cowls and fans.
7. A white seam ran through the terminal's reflection, and the lounge tinted the whole apron brown. Closed, and weaker.
8. The waiter wore a convict's stripes. A plain waistcoat.
9. Columns and pots had flat sides, and the truck's windscreen sank into its cab. Round, and set out.
10. The tower was a white lump. Slits, a gallery, darker walls at its foot.

Second round:
11. Grass by the concrete was brown lumps. Blades now.
12. Trees were mustard yellow. The green of May.
13. In the `hall` view one saw a bare wall and hardly the jet. A gallery, lockers, and a nearer spot.
14. Blue lamps could not be seen. They have a glow.
15. Mirrored edges were torn. Softer.
16. A black drain crossed the foreground. Moved.
17. The deck floated at Low. It has a dark edge under it.
18. The terminal's ends were open, with rings for mullions. Glazed.
19. A hedge crossed a road, and two cars stood on the grass. Moved.
20. On an upright phone the camera of `hall` was thrown onto the roof, and the ground before `tower` was cut away. Both mended.

## What is to change in the shared files
- `frontend/world/sites.json`, `year-of-jets`: `"look": 271` in place of `200`, and `"width": 80` in place of `90`. The spot stays. (The brief's 298 belongs to its own camera.)
- `plain/told.ts`: nothing has to change. `ours: 'jet'` is not drawn once the place is built by hand.
- `dreams.json`: its position is some 760 m further south than that of `sites.json`, as the brief says. Harmless.

For others: `draw.ts` (round things at any angle, lit as curves), `people.ts` (people with faces, clothes and poses) and the soft `marking` lines of `wet.ts` could move to the kit.

## To be looked at on the true land
- The field is levelled from the hangars to the runway and blends into the land over 320 m. See that no step shows there.
- `clears` leaves out houses by the apron, the hangars, the tower and within 60 m of the middle of the newer hangar, which is 302 m long. What the map has at its ends, and its own runway and taxiways, may show beside ours.
- Our trees come on top of the map's, to the north and the west. Take ours first if it is too heavy.
- Whether the offices to the east look like glass.

## What I am not content with
- The reflection of the jet is broad and soft, without windows, and the other jets, the truck and the deck have none.
- The roof of the terminal has a crease where its wings meet.
- The foot of the tower is still plain, and the field between is one broad green.
- From some sides the camera is carried over the roofs, and they fill the lower half of the picture.
