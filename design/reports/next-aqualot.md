# More detail on the yacht of Aqualot

Branch `claude/next-aqualot`, from `life/next`. In the pairs, before is on the left.

![The stern at dusk](next-aqualot/stern.jpg)
![The bow by night](next-aqualot/bow-night.jpg)
![The side by day](next-aqualot/side-day.jpg)
![From above by night](next-aqualot/above-night.jpg)

## Cause

- **She used a sixth of her budget.** Her close model had 3,984 triangles of 25,000. Her hull had next to no flare, her decks were flat slabs, and her rooms were a glowing strip painted on dark glass.
- **Her side was patched with hard shade.** Far from the board a model finds its shade in a picture of its heights. Whatever overhangs counts as solid down to the water, so her own edge darkened her own side in steps.
- **From the board on High and Ultra she was the same model as close to**, with details smaller than a dot, which flicker.

## What she is now

- **One set of lines for both yachts**, in `frontend/src/world/places/built/aqualot/lines.ts`: sheer, flare, a fine bow with a stem that leans forward, heights of decks, the waves of the stern. The yacht on the board and the one at the real place are built from it. It lies in the place's folder because a place may import nothing from outside.
- **The stern**: five terraces with edges like waves, water that falls from one to the next, a stair on either side, and a platform at the sea.
- **The bow**: a lounge behind one tall window under a white brow. Above it a pad for a helicopter, with a hangar whose door is a little way up.
- **The decks**: long and thin at the edge, with a line of light beneath. Real rooms stand behind the glass, some lit and some not. Beds, parasols, sofas, a long table, a few people, mast and domes. Her tender lies alongside.
- **Her side**: a long strip of cabin windows, round ones below, a knuckle, an anchor pocket and a dark waterline.
- **The water**: ripples part from her side and run off astern, and lamps shine under her after dark. They stand still with less movement.

## Three distances

**From the board** she is now a model of her own, `aqualotAfar.ts`, the same on every level. Her lit decks are kept, and whatever is smaller than a dot is left out.

![From the board, eight times enlarged](next-aqualot/from-the-board.jpg)

To measure flicker, the camera was moved by parts of a dot over eight pictures. The figures say how far the brightness of a dot jumps, out of 255.

| | Before | Now |
| --- | --- | --- |
| On the ship, on average | 4.2 | 3.5 |
| On the ship, at most | 118 | 61 |
| In her reflection, on average | 3.3 | 1.9 |

**Close to**, in the real game on a laptop, and then from the board:

![Look closely](next-aqualot/look-closely.jpg)
![In a game](next-aqualot/in-a-game.jpg)

**At the real place** she keeps that place's planks, rooms with depth and running water. Her reflection follows the new shape.

![The door of the place](next-aqualot/place-door.jpg)
![Up her stern](next-aqualot/place-steps.jpg)
![Her bow, now](next-aqualot/place-bow.jpg)

**In the lobby** the picture is new. The palm on the quay was as tall as the ship was long, so what stands there is now to her scale.

![The picture in the lobby](next-aqualot/lobby.jpg)

## Figures

| Triangles | Before | Now | Limit |
| --- | --- | --- | --- |
| Close to, with her tender | 3,984 | about 16,300 | 25,000 |
| From the board, with her tender | 3,984 on High | 2,568 | 9,000 |
| Lobby model | not counted | 19,366 | 25,000 |
| Real place, Medium | 309,000 | 317,000 | 420,000 |
| Real place, Low | 78,000 | 80,000 | 90,000 |

She costs one more draw for the water, and close to on Medium and above one more for the glass. The code of the board grew by 1.4 KB. What the page fetches first for the real place is still just under its 8 KB.

## What was checked

- **Pictures**: more than five rounds, from stern, bow, side and above, at dusk, by night and by day. "Look closely" was looked at in the real game at 1368x912, 1366x768, 1920x1080, 844x390, 390x844 and 320x568, on High, Medium and Low among them.
- **Tests**: all frontend tests (5,010 passed, 7 skipped), types, `budget`, `levels`, `resize`, `stage` in Check, `world:shaders` for this place, the guard of the maps and the owners of files. `table -- --keys` passed on all 5,430 pictures, before the last changes, none of which touched the table. There is no lint script in this repository. The server was not changed.
- **New tests**: `yacht.test.ts` holds her lines, what sticks out of her side, the plainer versions, which way every surface faces, and her shade. The test for what sticks out and the one for surfaces were each seen to fail on the fault they are for.
- **Check**: run 53192173689 was started on the finished code, commit 7ca6a5f9, and had not ended when this was written. Look at its result before this is joined.
- **Two reviews.** The engineer found seven things, all mended. The worst were surfaces that faced nowhere on the far model, a shader that was not ready when somebody came back from her, and that she would vanish if her close model failed to load. The auditor found no secrets, personal details or map data.

## Decided without asking

- **The tool for lobby pictures was broken**, so `tools/dreamPictures/page.tsx` was mended. It waited for finishing passes that nobody fetched, and drew everything paler than the game. A dream that was not touched now comes out as its old picture has it.
- **The stand-in for dreams** (`load/standIn.ts`) now prepares her shader too. It is shared, and no other dream changes by it.
- **The line of light** round her swells out round her tender.

## What is left

- **For the owner: how near she may come to the concept.** The brief asks for it, and the auditor noted that she is now more like it than before. No name, mark or badge is there, and no picture or model was used. Whether the likeness is acceptable is not for a test to say.
- **Nothing was timed on a graphics card**, as there was none here. Look at High on the laptop first.
- At the real place she was drawn on the stand-in land only.
- From close to, the people on the board's yacht are plain figures without faces or arms, as elsewhere far from the board.
- **A strip at the top of "Look closely" on a phone covers the picture.** On its side (844x390) it cuts off her upper decks, and upright it hides the hills. It is the same on `life/next` with the old yacht, and lies in the lobby, which is not this task's, so it was left alone. It will cut any tall dream.
