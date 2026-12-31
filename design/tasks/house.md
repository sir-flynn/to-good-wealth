# house: the house on the board, and above all its rooms

Branch `claude/house`, from `origin/claude/joined`. The owner asks for "very high quality details for it, especially the interior design". It is the house on the board (`frontend/src/models/house`), the one thing in sight for a whole game, lit from inside, all glass towards the players. Since `claude/last-touches` anybody can press it and come close. Its rooms are a few boxes for a sofa, a table and beds. They have to become rooms that somebody would want to live in and look round.

It stays the same house: outline, roofs, terraces, colours, place and size on the board, warm at dusk (`docs/DESIGN.md`). Everything is built in code, as the dreams are (`models/dreams` and `models/kit` show the standard and the way; the best of them are richer than the house, and must not stay so). No downloads, no bought models, no copy of a designer's piece that is still protected: forms of our own in the manner of the time. No brands, no pictures of real works of art.

## First, the design
Write `design/reports/house-design.md`, a page and a half, as an interior designer would, before any code: one idea for the whole house, three or four materials that run through it, a palette of about eight colours that glows at dusk and keeps the board's icons easy to read, and for each room what it is for, what is the one thing one looks at, how it is lit, and what tells of the people who live there. The game is about money and what it is for, told drily: a few quiet jokes for those who come close, never words that have to be read.

## The rooms
Find out which rooms can be seen, from the play view, the wide view and close to, from each side, by day and by night, and spend the detail there. At least:
- **Living room**: a deep sofa that turns a corner, two chairs of another kind, a low table with books and a bowl, a rug with a border, a fireplace in the big wall with fire that moves, shelves with books in uneven heights and objects between, a large picture of our own, a floor lamp that arches, long curtains drawn back.
- **Dining and kitchen**: a long table with eight chairs, laid for some, a row of hanging lamps over it, a stone island with stools, tall cupboards in timber, a tap, a hob and hood, bottles, fruit, a coffee machine, light under the shelves.
- **Stairs** that are really stairs, with open treads, a rail of glass or thin bronze and a tall hanging light in the well, from the hall with its door, a bench, a bowl for keys.
- **Upstairs**: a main bedroom with a made bed, cushions and a throw, headboard, bedside lamps, wardrobe, a chair with something left on it; a bath in stone by the window; a study with a desk, a telescope or a globe; a second bedroom of somebody younger.
- **The terraces and the roof** belong to it: loungers with towels, cushions, an outdoor table, a fire pit, pots and planting, the pool with its steps and lights under water, a book left open.
- **The building itself**: frames of the glass with their depth, sliding doors half open, floor edges, ceilings in timber slats with lights set in, skirting, reveals, gutters and drip edges, joints in the stone, the chimney, timber that turns the corner properly.

## The light
Light makes rooms. Pools under lamps, a wash down the timber wall, glow through curtains, light spilling onto the terrace and into the water, darker corners; not one even yellow. Each room a little different in warmth. Lamps follow the hours as today, room by room and not all in one second, and late at night a few go out. By day the rooms have daylight that falls in from the glass. Baked into the colours of the points where it costs nothing (as elsewhere in the project), drawn live only at High and Ultra.

## Levels and cost
Low has all the rooms and furniture that can be told apart in the play view, plainly. Medium adds the smaller things and soft shade. High and Ultra add fine edges, finer materials, reflections in glass and floor, moving fire, and what is seen only close to. What nobody can see from where the camera is, is not drawn: close things are made and fetched when somebody comes close, without a pause in the picture. Never a level at which it looks unfinished.
Measure before and after, at each level: triangles, draw calls, bytes, milliseconds to build, longest pause. The limits in the tests and `tools/budget.mjs` stand for the board; a part of its own for the rooms may have a limit of its own, as the finishing passes have. Say what it is and why.

## Look, and look again
Make a small tool, if there is none, that draws the house alone and in the game: the play view, the wide view, the close look from its four sides, a picture into each room, by day, at dusk and late at night, at each level, and a sideways and an upright phone. Look at every picture yourself, against your own design and against good photographs of such houses that you know. At least four rounds, and write down for each what was wrong. Ask of each room: would it be worth a photograph? Is anything floating, cutting through, repeated, too big or too small beside a door of 2.4 m? Is it still calm behind the pieces in play?

Commit the last set of pictures as small JPEGs under `design/reports/house/` (at most 24, 1366 px wide, under 150 KB each), as the owner will be shown them. Tests as for the other models. Every job of Check green.
