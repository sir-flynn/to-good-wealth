# Maps of real places: other people's work, each on its own terms

The game can fly from its globe down to real places. The pictures, heights and outlines it uses for that were made by others. They are not in this repository, and neither the [code licence](LICENSE.md), the [licence for artwork](LICENSE-ASSETS.md) nor the [licence for models](LICENSE-MODELS.md) covers them. They travel in archives of their own, which [`frontend/world/world.lock.json`](frontend/world/world.lock.json) lists. For every file it names the sources it was made from, and for every source its licence, its address, the day it was read and the words it asks for.

The archives are attached to the release [world-1](https://github.com/sir-flynn/to-good-wealth/releases/tag/world-1) of this repository. We have read each licence with care, and are not lawyers. If something here is not as you asked, write to hello@togoodwealth.com and we will put it right.

Players see "Maps © OpenStreetMap, EOX and others" in the bar below the picture, all the way to a place and while they are there, and on the first page and in the settings. There it opens the words below, with a link to every source and its licence. The same are under "Credits" at each place in "Look round the world".

## What each source asks for

None of these organisations has approved or sponsors this game.

| Source | Licence | Words to show |
| --- | --- | --- |
| [Blue Marble: Next Generation](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | Blue Marble: NASA Earth Observatory. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS). |
| [VIIRS Black Marble, 2016](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | City lights: NASA Black Marble |
| [VIIRS true colour, 10 June 2023](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | Clouds: NASA Worldview, VIIRS |
| [Natural Earth](https://www.naturalearthdata.com) | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) | Coasts: Made with Natural Earth |
| [Sentinel-2 cloudless 2017](https://cloudless.eox.at) | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) | EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2017), CC BY 4.0, colours changed |
| [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | [Open, each source by its own terms](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | Heights: Terrain Tiles by Mapzen, changed for the game. Global ETOPO1 terrain data: U.S. National Oceanic and Atmospheric Administration. GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Produced using Copernicus data and information funded by the European Union - EU-DEM layers. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | Map data © OpenStreetMap contributors, available under the Open Database License (ODbL) |
| [Scottish Public Sector LiDAR, phase 2, height grids (DSM and DTM)](https://remotesensingdata.gov.scot) | [Open Government Licence 3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | Copyright Scottish Government and SEPA (2014). Licensed under the Open Government Licence v3.0. Heights changed. |
| [Sentinel-2 cloudless 2016](https://cloudless.eox.at) | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) | EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0, colours changed |
| [Terrain Tiles, from ETOPO1](https://registry.opendata.aws/terrain-tiles/) | [US government work, no copyright in the United States](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem:316) | Heights: Terrain Tiles by Mapzen, changed. Global ETOPO1 terrain data: U.S. National Oceanic and Atmospheric Administration |
| [Terrain Tiles, from 3DEP, GMTED2010 and SRTM](https://registry.opendata.aws/terrain-tiles/) | [Public domain](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | Heights: Terrain Tiles by Mapzen, changed. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey |
| [Terrain Tiles, from EU-DEM](https://registry.opendata.aws/terrain-tiles/) | [Copernicus, free, full and open with credit](https://land.copernicus.eu/en/data-policy) | Heights: Terrain Tiles by Mapzen, changed. Produced using Copernicus data and information funded by the European Union - EU-DEM layers |
| [Terrain Tiles, from the Environment Agency](https://registry.opendata.aws/terrain-tiles/) | [Open Government Licence 3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | Heights: Terrain Tiles by Mapzen, changed. © Environment Agency copyright and/or database right 2015. All rights reserved |
| [Terrain Tiles, from Natural Resources Canada](https://registry.opendata.aws/terrain-tiles/) | [Open Government Licence - Canada](https://open.canada.ca/en/open-government-licence-canada) | Heights: Terrain Tiles by Mapzen, changed. Contains information licensed under the Open Government Licence - Canada |
| [ESA WorldCover 2021, 10 m](https://esa-worldcover.org) | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) | © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0, changed |
| [High Resolution Canopy Height Maps, 1 m](https://registry.opendata.aws/dataforgood-fb-forests/) | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) | Meta and World Resources Institute (WRI) - 2024. High Resolution Canopy Height Maps (CHM). Source imagery for CHM © 2016 Maxar. CC BY 4.0, changed |
| [An invented land](https://togoodwealth.com) | [Made for the game](https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md) | An invented map, made for testing |

The invented land, in `frontend/world/test/`, is ours. You may use it as freely as the [models](LICENSE-MODELS.md).

A source is used only once it is on the list in `frontend/tools/world/sources.mjs`. Google's pictures and map data are not used for any land or building. (The list of places that the board can name began as the owner's own saved map there.) Nor is Sentinel-2 cloudless of 2018 or later, nor the point clouds (LAS or LAZ) of the Scottish survey's second phase: neither may be used commercially. `frontend/tools/world/refused.mjs` turns both away for whatever asks it first, as everything that fetches for the world has to.

## OpenStreetMap stays by itself

A place's file has up to three layers: `osm`, `survey` and `canopy`. They are joined only in the player's browser. The `osm` layer is made from OpenStreetMap. The `survey` layer holds heights from the public surveys listed above and, for the sea, ESA WorldCover. The `canopy` layer holds trees from the High Resolution Canopy Height Maps. Where a place uses OpenStreetMap, its outlines helped to make all three, and you may have all three, change them and pass them on under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The database in each of these layers is offered under that licence. Material in it from ESA WorldCover and the High Resolution Canopy Height Maps also stays under CC BY 4.0, and material from Open Government Licence sources also stays under that licence. Keep their credits. CC BY 4.0 does not allow a technical lock on its material.

The nearest pictures, and the heights in the same files, contain information from OpenStreetMap, which is made available under the Open Database Licence. The whole extract it was drawn from is published with the archive, under the same licence.

An archive therefore also holds `LICENCES.txt`, with every credit, licence and address, and an extract for every place that needs one, whose name ends in `-openstreetmap.json`. Where something lies near a private home, it is left out of the maps and of the extract alike, and `LICENCES.txt` says so. The list of archives says which maps and places each extract covers. Neither becomes part of the game's page. The file of a place names the licence and the layers it covers in its own description too.

## How to read the files

No key or lock is used on any of them.

A place's file begins with the letters `TGWP` and the length of its description, four bytes with the least first. The description is JSON, and says how many bytes each part takes, in the order they follow. A layer is JSON packed with raw deflate. It holds `buildings`, `water`, `areas`, `lines` and `hedges`, and in places `yards`, `holes`, `coast` and what is known of heights, kinds and roofs. Outlines are lists of metres, x to the east and then z to the south, from the latitude and longitude in the description, turned from true north by its `turn`. `frontend/src/world/maps/pack.ts` reads it.

A map's file has the same beginning, and a description that says which square of the Earth it shows. Then come its pictures, as WebP, and its heights, packed with raw deflate: each is a whole number of the `step` in the description, less what its neighbours to the left and above foretell, with all the low bytes before all the high ones. Where the description calls them `folded`, they were foretold a little otherwise, and 0, -1, 1, -2 and 2 are written as 0, 1, 2, 3 and 4. `readHeights` in `pack.ts` undoes that. The pictures and heights were cropped, resampled and recoloured from the sources above.
