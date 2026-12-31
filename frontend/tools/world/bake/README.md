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
node tools/world/bake/bake.mjs archive  --to <folder> --name world-asia-1.tar --hidden private-places.txt seven-wonders
```

Leave the names out to do every place. Whatever has been done is not done again, unless the map or the place has moved since: each piece of work is kept with the spot it was done for. `make --again` makes the maps afresh from what was gathered.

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

A map may carry a few words too. `picture` names another picture for it, such as `marble` where the usual one shows seams from high up. `mend` paints over cloud with the green beside it. `cloudy` is the share of cloud to let pass. `kept` marks a map that was made elsewhere.

## What stops it

A blank tile, cloud, a picture of the wrong size, a source or a survey of heights that nobody has approved, a pin with no such name near it in OpenStreetMap, a place on the private list, one near a private home whose spot is not settled, a finished map without the credit it needs, a map of more than 1.5 MB (0.7 light), and a place that is too much to download in all: see `weigh.mjs`. A map of a great city is packed a little tighter first, step by step, until it fits.

## OpenStreetMap's share

`archive` puts in the archive, for every nearest map, a file whose name ends in `-openstreetmap.json`: all that the map and the places on it were drawn from, as `../extract.mjs` has it, with the licence in it. What the maps leave out near a private home is left out there too, and the file says so. `LICENCES.txt` goes in beside them. The list of archives also names each region that was downloaded, with a sum of our own.

An archive is never replaced by another of the same name. Give the new one its own name, and name the old one with `--instead`, so that it takes its place in the list.

## Private homes

A place marked `home` has its position to three decimal places and nothing about what it was found by. Every one is given the same width. It gets the ground and the picture from space, as the maps have them, and nothing finer. No outline, road, tree, lamp or neighbour is drawn within 500 metres of it, on its own maps or on anybody else's, nor anything that passes or goes round it. The woods about it are raised evenly, as a clearing among them might be its garden, and a small pond is left out. `homes.mjs` measures that for the maps, the packs and what is offered of OpenStreetMap. Never write its real name or address here, in a commit or in a credit.

### On a private estate

An estate may be a landmark in itself, for its streets, its woods and its golf course. A home on one has `estate` too: a few rough circles, each `lat`, `lng` and `metres`, which between them hold every house of it and some way beyond. `estates.mjs` sees to the rest.

- **Drawn**: the streets, without names; the golf course and all that is on it; streams and wide water; the courts of a club; parks and wide open ground; the shape of the land and the picture from space; every street lit alike, on the nearest three maps; and trees, as thick and as tall as they stand about every 150 metres, but each one planted by us.
- **Never drawn**: any building, the club's own included; a drive, path, pool, garden, hedge, small pond, single court or car park; the edge of a wood or of a housing area, as those follow the plots; a street that ends with hardly a house along it, as that is somebody's drive; a lamp or a gap in the trees where a house is, nor a hollow in the woods that the fifth map raises. Whatever the baker does not know is left out too.
- **Our house is invented and so is its plot.** It stands on the golf course, at least 100 metres from every real building, or the baker stops. That spot was chosen for its view, and tells nobody where anybody lives.

The maps, the packs and what is offered of OpenStreetMap all go through the one sieve. A test bakes an estate with its houses and without them, and wants the very same files. Another puts a garden in every survey of the ground and its trees, and wants no hollow, lamp or gap that can be read where one was. Only the picture from space is as it came.

`unsettled` in `sites.json` names the private homes that nobody has placed yet. No nearest map is made within 15 kilometres of where the small globe has them.

`--hidden private-places.txt` refuses any place on the owner's list of those left off the board. The list has a name to a line, or only the part of one that would give a place away: a site is refused if its id, or what it says it was found by, has that anywhere in it. A latitude and a longitude may follow, with commas between, and then nothing within 300 metres may be a site either. `archive` will not run without it, or without `--no-hidden-list` from somebody who knows that there is none. A list that is missing or empty stops the baker.

## Where it all comes from

`net.mjs` lists the only servers that may be asked, and how gently, and asks `../refused.mjs` about every address first, those it is sent on to as well. `../sources.mjs` lists the sources whose terms have been read. Anything else is refused. OpenStreetMap comes from Geofabrik's extracts, not from the public query servers, which are for its own community. Each tile of heights says whose survey it holds, and a survey we have not read the terms of stops the baker. Austria's is one.
