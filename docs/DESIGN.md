# Design direction: Dusk terrace

Chosen by the owner on 2026-12-24 from the design canvas. References in `design/`: `dusk-terrace/board.jpg` (target picture),
`dusk-terrace/Dusk.dc.html` (interface over it), `dusk-terrace/scene/` (three.js source of that picture), `logo/Logos.dc.html` (use logo 1, House and sun).

**Idea:** the board is the terrace of a low modern desert house on still water, half an hour after sunset. Stone, timber, glass and water, never a boxed game.
Kinds of space differ by inlaid icon and a restrained change of material, not by bright fills. Purple anchors everything. No alcohol imagery in the brand.

| Token | Hex | Use |
| --- | --- | --- |
| `--dusk` | `#2E1A47` | things on the table, night, text on light |
| `--plum` | `#53336D` | stone, secondary surfaces |
| `--mauve` | `#A183A6` | stone, quiet lines |
| `--plaster` | `#F4E9EF` | text on dark, light stone |
| `--lamplight` | `#FFB469` | the one accent: the active space, the main button, what is new, the part of a bar that is yours |
| `--paper`, `--ink` | `#FBF6EA`, `#2B211B` | cards, letters and whatever lies open |
| `--table`, `--brass`, `--maroon` | `#4A2F63`, `#BC9A66`, `#7A4353` | the table, keys and plate, the passport |

**Type:** Krona One (titles, prices, big numbers) and Albert Sans Variable (everything else, tabular figures for money), via @fontsource. Krona's W
overlaps itself at large sizes, so the logo uses the redrawn paths in `Logos.dc.html`.
**Interface:** things on a table, drawn flat with square corners, and never lifted, tilted or shaded. A card is paper, with a thin plaster roofline overhanging its left edge, like the house. Left-aligned text.
One thing shows one figure, a slip that sticks out of it says why it changed, and the rest is inside. Answers to a choice all look alike: the one solid lamplight button is only for where there is one thing to do. What only you know is never on anything that others see.
Every state, slip, card and movement is in `design/table/rules.md`.
Sentence case, no all-caps labels, no eyebrow text, no middle-dot metadata, no arrows on buttons, no emoji, no gradient decoration. Buttons say what
happens ("Go for dinner", "Stay in"). Money: `£12,400`. AA contrast at every time of day (nothing that is read is seen through), visible focus.

## Day, night and weather
A full day passes every 90 seconds: dawn, day, dusk, night, with dusk longest because it is the signature. Weather drifts between clear, breeze, haze, light rain
and a rare storm. Both are pure functions of the wall clock and the room code, so every player sees the same sky with no extra messages.
Icons, pieces and the active space must stay easy to read at every moment. Lamps in the house come on at dusk. Purely atmospheric: it never affects the rules.
Settings can hold the sky at dusk or turn weather off. `prefers-reduced-motion` starts with dusk held, weather off and *Reduce motion* on. Whatever the player then sets is what counts.

Sound: a mute button is on screen wherever there is room for it, from 1280 wide, and else one press away, at the top of Settings. Laptops show the name of the track with music on or off and next track; phones have the same at the top of Settings. Each scene draws at random from a short playlist (`frontend/src/audio/playlists.ts`). No vocals, ever.
When somebody gives in The Good Life, a small round stage with a lit microphone comes up beside the space, and a muted horn says a few words that nobody can make out: two phrases for the smallest gift, one more each time it doubles, six at most, then applause.

## Dreams and scenery
Each of the 31 dreams is a small sculpted model of the real thing, checked against photographs or published measurements where they could be found. They are one family:
- the same dark stone plinth, 3 units square; nothing taller than 2.2, at most 25,000 triangles (9,000 on Low);
- people of 0.1 to 0.19 units, without features; doors and furniture to match, with a prop enlarged only when it must read from the board;
- muted finishes from `sculpt/palette.ts` or the dream's own `finishes.ts`, lamplight in the windows from dusk, no brands, no likenesses;
- water glitters but never flares white.

Six stand on the water around the board, each on an island of its own at the end of a curved stone causeway with lamps, which comes ashore where that dream really has its way in. The shore hides the plinth:
chalk and grass for downland, snow and dark rock for the Alps, a ring of low rocks for a dream that is itself at sea. Aqualot is the exception: she always lies at anchor far beyond the board, in play or not, and when she is in play
her plot has a berth with a jetty and a tender instead of a second yacht. The house is always there too, furnished room by room (`design/reports/house-design.md`), each room with lamps that come on and go out by themselves, across open water with steps down to a causeway, with a low shore of hills and lit houses across the lake.
When somebody gives the Plain Bill to the whole table, a stone pillar box (`models/landmarks/`, at most 2,500 triangles) rises in the court across from the dice, no taller than the globe, and the
five spaces that now cost half get a small bronze sheet.
The lobby pictures are all drawn at dusk from one side by a script (see the frontend README), so they compare fairly.

## Playing pieces
Twenty-four small sculpted pieces (list in `protocol.ts`) in the owner's colour, from a muted set of eight. Real proportions first, and the colour must hold at night. The selector is quick: a visual grid in four groups with a large live
preview, one tap to choose, a "Pick one for me" button, and the last piece, colour and dream put back when a player joins a new game.

## Screens
Two real layouts, not one squeezed. A game is played on a table: everybody's place cards along the top, the board, this player's own things at the front edge, and a card dealt to them.
**Laptop:** the card at the right, and the dice where it will lie. **Phone, portrait:** the card over the foot of the board within thumb reach, and two things above it; it can be put away. **Phone, landscape:** two things at the left, the card at the right.
Tablets take whichever fits. `frontend/src/ui/table/places.ts` says where everything stands at any size. A thing opens over the board as what it is, such as a bank book or a passport (`Opened`), on paper, with tabs for the rest. If the game starts waiting for somebody who has a sheet open,
a lamplight bar on that sheet says so, without moving anything they are doing. Whoever has the turn has a line under their place card, lamplight for your own and pale for anybody else's, always with the words. Each place card has a bar: how far passive income has come towards expenses in The Grind, and points towards the flag outside it. The end of somebody else's bar stays open from 90%, as nobody is told how near they are after that.
Somebody new gets a tip where they need it, each once on a device (`ui/guide`). A tip never covers or holds up a move, and can be turned off where it stands or in Settings. Touch targets at least 44 px, safe-area insets respected, one finger orbits, two fingers zoom.

## Movement
On the table everything moves once and never in a loop, one thing after another in the way the eye goes, and only by place and by how much it is seen through. A card is dealt in 320 ms, things slide down in 220, a slip rises in 260. All of it starts fast and settles, but for a stamp,
which gathers speed and lands hard. Nothing waits for a movement: what has changed is there at once, and any press or key ends whatever still moves. The introduction moves the same way. With *Reduce motion*, cards and sheets fade in and all else is simply there.

## Graphics quality
Auto (default), Low, Medium, High, Ultra. Auto starts from the device and steps down or up on measured frame time. Low must run on a five-year-old laptop or phone. Ultra draws more pixels than the screen has, up to about seven million, and brings them down to size; Auto climbs to it only on graphics cards known to manage it.
So that a laptop stays cool, the picture is drawn at most about 60 times a second, and about 30 while nothing on the board moves and no hand is on it. A line beside the choice says that a finer picture runs hotter.
On Low and Medium, dreams across the water use their light versions; on Medium the one being looked at is drawn in full.
There are two views. The near one is for play and shows the board as large as the window allows, with the house beyond it. The wide one shows the whole bay with all six dreams: before a game, as one begins, while it is paused and whenever "Whole bay" is pressed. That stands with the board and one's own town in one control, which says where the camera is and never moves: under the mark on a laptop, and behind *Look* in the corner of a phone. No icon is hidden in either. The camera goes over to a dream while its card is up, when it is pressed, or *See your dream* behind its picture is, and when it is won, and to the house when that is pressed. Every plot is looked at from beside its gate, with no other dream behind the one in view or before it. In a laptop's window it also comes closer to go round the board with a piece, until the player takes hold of the view.
The shadow map holds the board and the house. The dreams stand beyond it and find their own shade, from Medium up.
