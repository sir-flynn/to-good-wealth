# next-look: straight to what was asked for

Branch `claude/next-look`, from `life/next`. Both points are done. The frontend only; the server is as it was.

## 1. One press, one movement

**It was not the globe that arrived, nor the graphics card.** I logged the camera's goal and position in every picture of the built page. The goal was right from the first picture, and the camera still went wrong. Four causes, of which the first is the one that was seen:

| Cause | What was seen | Now |
| --- | --- | --- |
| After a hand on the picture the camera leaves its aim alone for 4 seconds, so that it does not pull against somebody who looks round. A press on a dream is a hand on the picture too, and so is a scroll. Distance and angle did not wait. | It came nearer to the globe, stood there until the 4 seconds were over, and then went to the model. In the game at every press on a dream or the house itself. | Whatever is asked for ends that patience. |
| In the lobby the camera set off before the server had given the dream its plot. | With a slow line it went to plot 0, and then right across the board to plot 3. | It waits for the plot. |
| On a phone the canvas has the whole window only some pictures after the papers fold. | A goal for the small canvas, then another. | It waits for the room, one second at most. |
| A visit to a town gave the camera back where it had taken it, whatever had been asked for since. | From the whole bay to a town and "Back to the board": first to the bay, then to the board. | It flies home to where the board wants it, also when that changes on the way. |

**A model that is not there yet.** The camera stays, the papers stay, and the button says "The model is coming". Once there is a picture, a plot and a model, it goes once. A second press takes it back. So does anything else that is asked for, one's own dice, and closing the sheet it was pressed on. After 30 seconds it is dropped, as nobody should be taken away minutes later. On the board the dream's label says it too.

**"See the real place"** from a close look: the camera stays at the model until the place is ready, then draws back to the globe once and flies. In the lobby it used to wait its full 2.5 seconds at the globe each time, because the picture there always drifts a little. That wait is gone.

![A press on a dream in the game. Above before, below now](next-look/press-on-a-dream.jpg)

The first picture of each row was taken soon after the press: above, the camera is still at the globe. The two rows are two games with other dreams. The times come from the log, not from these pictures.

## 2. The way to the real place

It was one more outlined button among others. It is now **an air ticket**: torn at both ends, with the board's globe on its stamp, "Fly there" in the typeface of the titles, and what there is to see beneath it. Where there is room, a dotted line leads to an aeroplane. It brings its own colours, the sand of the slips and plum, so it is the same on a card, on a strip and over the board. Sun-orange is only the small flight on the stamp.

| State | Says | Besides |
| --- | --- | --- |
| To be had | Fly there. See the real place | The aeroplane at the end of a dotted line |
| Being made ready | Getting it ready. Press to stay here | The globe turns, the aeroplane is at the start |
| Ready | Ready to fly. Press to stay here | The line is drawn through |
| Not now | Fly there. Not now: the table needs you, or no connection | Pale, and can still be found and read |

Decided on the way:

- It used to vanish when pressed and while somebody was needed, and took the keyboard's place with it. It stays now. Over the board in a game it still gives way to the notice that stands in the same spot.
- "See where it is" and "See the real place" were two names for one thing. It is "Fly there" everywhere.
- The offers over the board ("See your dream", "See where Gleneagles is") have the same ticket. For somebody who wants less movement it says "See a picture".
- The list "Look round the world" keeps its plain buttons: a ticket in every row would shout.

![Every state, on every ground](next-look/states.jpg)
![The lobby, before and now](next-look/lobby.jpg)
![A phone, before and now](next-look/phone.jpg)
![Before at the top left, then over the board and on the sheet](next-look/where-it-stands.jpg)
![Other sizes](next-look/sizes.jpg)
![320x568](next-look/small.jpg)

## Checked

- `camera/oneMovement.test.tsx` follows the camera from the press to where it rests, in six windows: dreams, the house, the whole bay, the board again, a flight, towns. Pressed on a button, on the picture, and just after a scroll. With the old camera 90 of its first 179 fail.
- In the built page with the real server, drawn in software at Low: a press in the game, the lobby with a line held up by half a second, a second look after a scroll, a phone, and a whole press on "Fly there" up to the flight. The land there is the invented one, lent to the cabin on the lake.
- Types, all frontend tests, the budget and the guard against real maps. There is no separate lint.
- `npm run table -- --keys`: the whole run found one thing, 72 times over. It could not tell what the words of the ticket stand on. The words now say so, nothing looks different, and the moments with the ticket were run again at all 13 sizes and are right. The rest was not run again after that one line.
- Check was red on the last commit with code, `5e1110b9`, in `journeys` alone: the tools still looked for the button by the name it had before. That was mended once the jobs were joined.
- Two reviews. The security audit found no leaks. The engineer found six real faults in the waiting and in the way home from a town, all mended, each with a test.

## Left

- **Not seen on a real graphics card.** There is none here, so how smooth it looks on the owner's laptop is still to be looked at. What was measured is where the camera goes, not how many pictures it takes.
- After a flight from a close look in the lobby, the camera lands at the globe and then goes on to the dream. That is two movements, as it was. A flight cannot end at the dream, since the globe is behind the camera there.
- The globe still turns for about a second before the camera leaves the board. That is part of the flight.
- **The table has 0.1 KB left** of its 142.2 (it was 140.3, now 142.1). Whoever joins the jobs will have to find room or move the limit.
- One commit of this branch was folded into another and pushed again, as the guard took a drawing of made-up continents in it for the outlines of a real place. The drawing is simpler now.
