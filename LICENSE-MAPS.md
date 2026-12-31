# Maps of real places: other people's work, each on its own terms

The game can fly from its globe down to real places. The pictures, heights and outlines it uses for that were made by others. They are not in this repository, and neither the [code licence](LICENSE.md), the [licence for artwork](LICENSE-ASSETS.md) nor the [licence for models](LICENSE-MODELS.md) covers them. They travel in archives of their own, which [`frontend/world/world.lock.json`](frontend/world/world.lock.json) lists. For every file it names the sources it was made from, and for every source its licence, its address, the day it was read and the words it asks for.

No archive has been published yet. This page has to be read by somebody qualified before one is.

## What each source asks for

| Source | Licence | Words to show |
| --- | --- | --- |
| [Blue Marble: Next Generation](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | Blue Marble: NASA Earth Observatory |
| [VIIRS Black Marble, 2016](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | City lights: NASA Black Marble |
| [VIIRS true colour, 10 June 2023](https://gibs.earthdata.nasa.gov) | [NASA, free to use with credit](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | Clouds: NASA Worldview, VIIRS |
| [Natural Earth](https://www.naturalearthdata.com) | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) | Coasts: Natural Earth |
| [Sentinel-2 cloudless 2017](https://cloudless.eox.at) | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) | Sentinel-2 cloudless (https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2017), CC BY 4.0, colours changed |
| [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | [Open, each source by its own terms](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | Heights: Terrain Tiles by Mapzen, made from ETOPO1, GMTED2010 and SRTM (US Geological Survey and NOAA), and from data produced using Copernicus data and information funded by the European Union (EU-DEM layers) and Environment Agency copyright and/or database right 2015 |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | Map data © OpenStreetMap contributors, ODbL |
| [Scottish Public Sector LiDAR, phase 2](https://remotesensingdata.gov.scot) | [Open Government Licence 3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | Contains Scottish Public Sector LiDAR data, Crown copyright, licensed under the Open Government Licence v3.0 |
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

A source is used only once it is on the list in `frontend/tools/world/sources.mjs`. Google's maps, in any form, are not used, nor is Sentinel-2 cloudless of 2018 or later, which may not be used commercially.

## OpenStreetMap stays by itself

A place's file has one layer for each source: `osm`, `survey` and, later, `canopy` and `footprints`. They are joined only in the player's browser. The `osm` layer is a database made from OpenStreetMap, and you may have it, change it and pass it on under the same Open Database Licence.

To read it: a file begins with the letters `TGWP` and the length of its description, four bytes with the least first. The description is JSON, and says how many bytes each part takes, in the order they follow. A layer is JSON packed with raw deflate. It holds `buildings`, `water`, `areas`, `lines` and `hedges`, and in places `yards`, `coast` and what is known of heights, kinds and roofs. Outlines are lists of metres, x to the east and then z to the south, from the latitude and longitude in the description, turned from true north by its `turn`. `frontend/src/world/maps/pack.ts` reads it.
