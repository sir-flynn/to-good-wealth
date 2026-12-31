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
node tools/world/bake/bake.mjs archive  --to <folder> --name world-asia-1.tar seven-wonders
```

Leave the names out to do every place. Whatever has been done is not done again. `make --again` makes the maps afresh from what was gathered.

## Six maps to a place

Each map is a square with north up, measured in metres from its own middle. They reach 3,200, 800, 200, 50, 12.5 and 3.125 kilometres from the middle. Neighbours share: a place may stand up to a fifth of a map's width from its middle. `src/world/maps/where.ts` says where a map lies about a place that is not at its middle.

Each map takes its light from the finished one round it, so make them from the widest down. `bake.mjs` does.

## A place in `world/sites.json`

| | |
| --- | --- |
| `id` | The dream or place it is for |
| `lat`, `lng` | Where our building stands |
| `look` | The way the camera faces, in degrees from north |
| `width` | How many metres the building takes up |
| `grade` | `setting`: a real landmark is in the picture. `plot`: our building stands on ground that only has to suit it |
| `near` | What it was found by in OpenStreetMap, how many metres off it may be, and the day it was read |
| `extract` | The part of [Geofabrik's downloads](https://download.geofabrik.de) that it is in |
| `on` | The nearest of its maps, chosen by `plan` |
| `home` | Somebody's private home. See below |

A map may carry a few words too. `picture` names another picture for it, such as `marble` where the usual one shows seams from high up. `mend` paints over cloud with the green beside it. `cloudy` is the share of cloud to let pass. `kept` marks a map that was made elsewhere.

## What stops it

A blank tile, cloud, a picture of the wrong size, a source or a survey of heights that nobody has approved, a pin with no such name near it in OpenStreetMap, and a place on the private list.

## OpenStreetMap's share

`archive` also writes `<name>-openstreetmap.json.gz`: everything that the nearest maps were drawn from. Its licence asks that it be offered wherever the archive is published.

## Private homes

A place marked `home` has its position to three decimal places and nothing about what it was found by. It gets the ground and the picture from space, as the maps have them, and nothing finer. No outline, tree or neighbour is drawn within 500 metres of it, on its own maps or on anybody else's. Never write its real name or address here, in a commit or in a credit.

`--hidden private-places.txt` refuses any place on the owner's list of those left off the board.

## Where it all comes from

`net.mjs` lists the only servers that may be asked, and how gently. `../sources.mjs` lists the sources whose terms have been read. Anything else is refused. OpenStreetMap comes from Geofabrik's extracts, not from the public query servers, which are for its own community. Each tile of heights says whose survey it holds, and a survey we have not read the terms of stops the baker. Austria's is one.
