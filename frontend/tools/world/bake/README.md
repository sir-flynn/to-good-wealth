# The baker

Makes the maps that the game flies through on its way down to a place, for anywhere on Earth. The maps never go into git: they are written to a folder you name.

```
npm ci --ignore-scripts                                  # once, in this folder
cd ../../..                                              # the rest runs in frontend
node tools/world/bake/bake.mjs plan                      # chooses the maps, once a place is added to world/sites.json
node tools/world/bake/bake.mjs outlines --to <folder> seven-wonders
node tools/world/bake/bake.mjs pins     --to <folder> seven-wonders
node tools/world/bake/bake.mjs gather   --to <folder> seven-wonders
node tools/world/bake/bake.mjs make     --to <folder> seven-wonders
node tools/world/bake/bake.mjs stale    --to <folder> seven-wonders    # says what make would make again
node tools/world/bake/bake.mjs archive  --to <folder> --name world-asia-1.tar --hidden private-places.txt seven-wonders
```

Near a private home `archive` wants `--homes <file>` too, and `make` takes it: see below.

Leave the names out to do every place. Whatever has been gathered is not gathered again, unless the map or the place has moved since: each piece of work is kept with the spot it was done for.

A finished file has a mark beside it, in a file of the same name that ends in `.for`, of all that it was made from: its line in the list, the private homes about it, what was gathered, the map round it, and the baker's own files that say how things are drawn. `made.mjs` works it out. `make` makes again whatever has another mark now, or none, and `archive` refuses it. So a change to how things are drawn, even to a comment, means making every map again. `make --again` does so in any case.

The folder must be outside any repository, or begin with `frontend/.world`, which git leaves alone.

The places round Gleneagles, which are all of Britain and Denmark, lie in maps that were made elsewhere. Name the folder that has those with `--standing`. `bake.mjs ready` says which places need it.

## Six maps to a place

Each map is a square with north up, measured in metres from its own middle. They reach 3,200, 800, 200, 50, 12.5 and 3.125 kilometres from the middle. Neighbours share: a place may stand up to a fifth of a map's width from its middle. `src/world/maps/where.ts` says where a map lies about a place that is not at its middle.

A middle is either a site's own, found in OpenStreetMap, or a round number of degrees. It is never the pin of another place in `places.json`, as those came from a map we may only check against. They do say about where a map would serve the most places.

Each map takes its light from the finished one round it, so make them from the widest down. `bake.mjs` does.

## A place in `world/sites.json`

| | |
| --- | --- |
| `id` | The dream or place it is for |
| `lat`, `lng` | Where our building stands |
| `look` | The way the camera faces, in degrees from north |
| `width` | How many metres the building takes up |
| `grade` | `setting`: a real landmark is in the picture. `plot`: our building stands on ground that only has to suit it |
| `tall` | How high the building is, as `metres` or `storeys`, and `from` where that was read. For when OpenStreetMap has nothing, or the height of a tower |
| `usual` | Metres to give a building there that nobody has measured |
| `near` | What it was found by in OpenStreetMap, how many metres off it may be, and the day it was read |
| `extract` | The part of [Geofabrik's downloads](https://download.geofabrik.de) that it is in |
| `on` | The nearest of its maps, chosen by `plan` |
| `home` | Somebody's private home. See below |
| `estate` | For a home on a private estate that is drawn with care. See below |

A map may carry a few words too. `picture` names another picture for it, such as `marble` where the usual one shows seams from high up. `mend` paints over cloud with the green beside it, and so over the circles in `spoilt`, each `lat`, `lng` and `metres`, where the picture itself is at fault. `cloudy` is the share of cloud to let pass. `kept` marks a map that was made elsewhere.

### Moving a place a little

1. Change its line in `world/sites.json`: `lat`, `lng`, and whatever else goes with them, such as what it is found by. Only `look` or `width`? Then go on at 4, with `make`.
2. `plan`, and never `plan --again`: that gives every place new maps. Settled maps stay where they are, so `git diff` should show no other map than you expect.
3. `outlines`, `pins` and `gather`, each with the names of the places that moved.
4. `stale`, to see that only what you mean to change is made again, and then `make`, with the same names.
5. `archive` with **no** names, `--name` a new name, `--instead` the one before, `--standing`, `--hidden` and `--homes`.

**`archive` with names lists only those places.** With `--instead` it would take every other one off the list.

## What stops it

A blank tile, cloud, a picture of the wrong size, a source or a survey of heights that nobody has approved, a pin with no such name near it in OpenStreetMap, a place on the private list, one near a private home whose spot is not settled, a place where whoever arrives would come in through a hill, a finished map without the credit it needs, a map of more than 1.5 MB (0.7 light), and a place that is too much to download in all: see `weigh.mjs`. A map of a great city is packed a little tighter first, step by step, until it fits.

## OpenStreetMap's share

`archive` puts in the archive, for every nearest map, a file whose name ends in `-openstreetmap.json`: all that the map and the places on it were drawn from, as `../extract.mjs` has it, with the licence in it. Of what people have written there it keeps only numbers and the words that `osm.mjs` lists, as anything else may be a name. What the maps leave out near a private home is left out there too, and the file says so. `LICENCES.txt` goes in beside them. The list of archives also names each region that was downloaded, with a sum of our own.

An archive is never replaced by another of the same name. Give the new one its own name, and name the old one with `--instead`, so that it takes its place in the list.

## Private homes

A place marked `home` is not where the home is. Its spot is drawn at random among those with two decimal places that lie 1.1 to 2.5 kilometres from it, on ground that suits our building, and nothing is told of what it was found by. The maps round it and its pin on the small globe go by that spot too. The building we made up stands there, and `look` goes with that house and the ground there, not with the home. Every one is given the same width. It gets the ground and the picture from space, as the maps have them, and nothing finer. No outline, road, tree or neighbour is drawn within 3 kilometres of that spot, and so none within 500 metres of the home, on its own maps or on anybody else's, nor anything that passes or goes round it, be it a wood or a road. The woods about it are raised evenly, as a clearing among them might be its garden, and a small pond is left out. No building there lights a lamp on any map that tells of buildings, which are all but the widest two: only the glow that the whole neighbourhood has from space is left, and it fades from each map to the next one in. `homes.mjs` sees to that for the maps, the packs and what is offered of OpenStreetMap, which leaves out just what the maps do.

What is kept quiet shows on a map, as a hole in the streets, and in the lamps and the woods, which come back little by little beyond it. That may be seen by anybody, as it is a circle about the spot on the list and tells nothing that the list does not. Somebody who has the maps, the list and all of this still has a ring of nearly 16 square kilometres to look in. A test in `quiet.test.mjs` works back from the lamps in that way.

**That is no protection against somebody determined.** A home is a building, and pictures from space show anybody where the buildings are. Where few stand in the ring, few are left to choose from, and whoever knows a little more, such as what sort of house it is, has fewer still. All this does is keep the game from pointing at a house. On your own computer, and never on GitHub, `make` and `archive` say so if there is little built ground about a spot. They go on all the same.

So:

- Let `spots.mjs` draw the spots, all of them at once, and take what comes:
  `node tools/world/bake/spots.mjs --to <folder> --homes <file>`. It wants a clone with every branch fetched, and takes no spot twice. Ground suits if no water lies within 50 metres and it rises no more than 20 metres across them, and nothing else is asked of it. It sets the pins of the dreams too, and drops the maps that bear the home's name, so that `plan` gives them new middles. Never nudge a spot, nor draw again for a view.
- `look` is the way that the house was built to be seen from, and `spots.mjs` leaves it as it is. Should the land at a new spot stand in the way of that, `archive` says so: then turn the model and `look` together. Neither may have anything to do with where the home is.
- Never publish two sets of maps with different spots or circles for one home, nor two lists. So such work comes to main as one new commit, never by a merge, and `guard.mjs --since` looks for it. Do not draw again without need.

Where the homes really are is in a private file, as `{ "<id>": { "home": { "lat", "lng" } } }`. `archive` stops without `--homes <file>` if a map that is wanted shows the ground about one. It refuses a spot, or the middle of a map, that is less than 1.1 kilometres from the home, a spot too far off for the quiet ground to cover the home, and any other place within 300 metres of one. It never says a position.

Never write its real name or address here, in a commit or in a credit.

### On a private estate

An estate may be a landmark in itself, for its streets, its woods and its golf course. A home on one has `estate` too: a few rough circles, each `lat`, `lng` and `metres`, with two decimals as well, which between them hold every house of it and some way beyond. `estates.mjs` sees to the rest.

- **Drawn**: the streets, without names; the golf course and all that is on it; streams and wide water; the courts of a club; parks and wide open ground; the shape of the land and the picture from space; every street lit alike, on the nearest three maps; and trees, as thick and as tall as they stand about every 150 metres, but each one planted by us.
- **Never drawn**: any building, the club's own included; a drive, path, pool, garden, hedge, small pond, single court or car park; the edge of a wood or of a housing area, as those follow the plots; a street that ends with hardly a house along it, as that is somebody's drive; a lamp or a gap in the trees where a house is, nor a hollow in the woods that the fifth map raises. Whatever the baker does not know is left out too.
- **Our house is invented and so is its plot.** It stands on the golf course, at least 100 metres from every real building, or the baker stops. That spot was chosen for its view, and tells nobody where anybody lives, so it alone may have a third decimal: no spot on the course has only two. The maps round it have two.

The maps, the packs and what is offered of OpenStreetMap all go through the one sieve. A test bakes an estate with its houses and without them, and wants the very same files. Another puts a garden in every survey of the ground and its trees, and wants no hollow, lamp or gap that can be read where one was. Only the picture from space is as it came.

`unsettled` in `sites.json` names the private homes that nobody has placed yet. No nearest map is made within 15 kilometres of where the small globe has them.

`--hidden private-places.txt` refuses any place on the owner's list of those left off the board. The list has a name to a line, or only the part of one that would give a place away: a site is refused if its id, or what it says it was found by, has that anywhere in it. A latitude and a longitude may follow, with commas between, and then nothing within 300 metres may be a site either. `archive` will not run without it, or without `--no-hidden-list` from somebody who knows that there is none. A list that is missing or empty stops the baker, as does a position in it that cannot be read. `archive` says how many of its entries have a position, as only those are guarded by where they are. If none has, it stops, unless somebody who knows that says `--names-only`. The names and words of the dreams are read for those on the list as well, and for what is nearly one. A line that begins with `allowed:`, in capitals or not, and has the id of a dream says that the owner has seen that name and keeps it. If no dream has that id, the baker says so by the number of the line. Those lines are as private as the others, so nothing in git says which they are.

## Where it all comes from

`net.mjs` lists the only servers that may be asked, and how gently, and asks `../refused.mjs` about every address first, those it is sent on to as well. `../sources.mjs` lists the sources whose terms have been read. Anything else is refused. OpenStreetMap comes from Geofabrik's extracts, not from the public query servers, which are for its own community. Each tile of heights says whose survey it holds, and a survey we have not read the terms of stops the baker. Austria's is one.
