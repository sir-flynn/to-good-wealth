# The Balmoral, built by hand

Branch `claude/place-the-balmoral`, from `life/places`. All of it is in `frontend/src/world/places/built/the-balmoral/`. It was drawn on the stand-in land only, in software, never on the
true land and never on a graphics card.

## What is there
- **The hotel**: four different fronts with built windows, bows and oriels, a balcony, a deep cornice on blocks, scrolled gables, turrets, four ribbed domes, slates with dormers, chimneys and
  the court. The south and west sides go down below the street to the station.
- **The clock tower**: arcade on brackets, four clocks with Roman hours, leaden spire, lantern and the open iron crown.
- **Round it**: Princes Street with kerbs, markings, tram tracks, lamps and a stop; the market's roof with beds, benches and wedges of glass; Waverley Steps; North Bridge with its iron arches;
  the station's glass; Register House with the bronze rider; the old post office; nine shops opposite. A doorman, a piper, buses, cabs, bicycles and a tram.
- **Far off**: the Monument, the Castle on its crag, Calton Hill, St Giles, the tall spire, the coiled hotel and a ridge of old town houses.
- **Views**: `door`, `hill`, `bridge`, `entrance`, `market`, `square`, `west`, `above`; upright ones for `door`, `bridge`, `market` and `hill`.
- **Light**: golden, 1 May, sun 5 degrees high. By that sun it is about four minutes past eight, so the clock says 8:07. The brief's 21:18 would be after sunset.

## Figures, on the stand-in
| | Triangles | Most wanted | Shapes |
| --- | --- | --- | --- |
| Low | 86,053 | 90,000 | 6.4 MB |
| Phone | 101,077 | 165,000 | 6.8 MB |
| Medium | 299,915 | 420,000 | 14.8 MB |
| High and Ultra | 299,915 | 600,000 | 14.8 MB |

Of any one place, gzipped: 2.6 KB for the page, 22.5 KB for the worker. `npm test`, `typecheck`, `world:guard`, `build -- --manifest` and `budget` pass. Check was not started, as the task
says. No Go was touched. No times were measured: without a card they mean nothing.

## What was looked at
Arrival at all five levels; the other views at Medium, most of them at Low and on a phone too; 1366x768, 390x844 and 844x390; dusk and day; `--round` at Medium by dusk, and by day at Low before the
last mends. Once with the whole stand-in 6 m higher, to see that nothing depends on the height of the street. Beside `top-table` from the same studio. Not beside Gleneagles, and not beside
photographs: proportions come from the brief alone. The place adds nothing to the page's panels, so long names, keyboard and reduced motion were not tried.

## The twenty poorest things, all mended
First time: 1. shop windows were blank white. 2. Register House's gable was black and open. 3. The joints of the flagstones broke into blobs. 4. The coiled hotel was a stack of pots. 5. The
Castle was a plain box. 6. The market's roof was an empty floor. 7. The road before the camera was bare. 8. The wedges of glass burnt white. 9. The neighbours' roofs were grey sheets. 10. Bus and
bow windows were single panes.

Second time: 1. floodlight began at a hard line. 2. A useless block stood on the bridge. 3. Nobody was on the bridge. 4. The corner bays had no windows below the street. 5. `entrance` lost the
door. 6. The upright arrival pushed the tower to the edge. 7. Lantern and lit dormers were brown by day. 8. The clock was dead white. 9. Chimneys stood on the post office's towers. 10. No view
looked west to the Monument and the Castle.

## Where it departs from the brief
- **The trams turn north before the hotel**, at u -104, as I know the line to go by South St Andrew Street. The brief has tracks past the door. I had no map to settle it: `TURNING` in `street.ts` is the
  one place to change.
- The stone is greyer than the brief's colours, which came out yellow in this light.
- `hill` stands 300 m off but further north than the brief's spot, so that the Castle is seen beside the tower and not far to its left.
- The station's gutters are 11 below the street and its ridges 9.
- Left out: the moving tram, the haar in the valley and haze round the floodlights at Ultra. High and Ultra differ from Medium only in what the kit itself adds.

## To change in the shared files
- `frontend/world/sites.json`, `the-balmoral`: `"look": 20` becomes `"look": 92`. `"width": 60` stays. The spot does not move.
- `told.ts` and `dreams.json`: nothing. The place brings its own town, land and trees.

## To look at on the true land
- **The street's height** is read at u 0, v -42, and everything of ours is set on it. See that the map's street is clean there.
- `clears` takes out houses from u -190 to 150 and v -98 to 144, and for the old town's ridge from u -332 to 152 and v 165 to 266. Look for gaps and for streets that end in the air.
- Where our street meets the map's: in the west at u -190, in the east at u 150, and the bridge's south end at v 196.
- The Castle's crag is ours and 75 above the street. The true ground may stand out of it, or leave its foot bare. The same for the foot of both monuments on Calton Hill.
- `hill` stands 50 above the ground under it, which was nearly level here. On the true hillside that is too high: aim for 58 above the street.
- Register House, the post office and the shops stand where the brief's figures put them, to a few metres.
- The budget at Low: 4,000 are left under what was asked, before the true land is heavier.

## What could serve others
- `StreetKit.frame` in `rise.ts` draws a window frame once for each size and sets it down many times. Together with a coarser ground it took 3 MB off this place.
- `fromStreet` in `rise.ts` lets a place be drawn from nought at its street, wherever that lies.
- `limb` in `parts.ts` makes figures of bronze or flesh; `prism` makes turrets with flat sides; `display` and `cabin` in `finishes.ts` are lit shop windows and the windows of a bus.
- `tools/studio.mjs` needs the browser that Playwright's version names. Here another was installed, and it was pointed to that from outside the repository.

## What I am not content with
- At Low the stone is a good deal more golden than elsewhere, as no shadow lies on it.
- At Low the neighbours' windows are painted, and the Castle's crag is a smooth mound.
- Lit windows with their blinds down are flat pale squares from near by. That is the kit's window.
- The cabs are the kit's saloon, not the tall London kind.
- The Monument has the right outline but plain faces, which shows from nearer than the market.
