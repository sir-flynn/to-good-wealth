// The only places a map or an outline may come from. A new one is added here on purpose, once its terms have been read.
// Never: Google, in any form; Sentinel-2 cloudless of 2018 or later, which may not be used commercially; GlobalBuildingAtlas heights.
const CC_BY = { licence: 'Creative Commons Attribution 4.0', terms: 'https://creativecommons.org/licenses/by/4.0/' }
const EOX = 'https://cloudless.eox.at'

export const APPROVED = {
  invented: {
    title: 'An invented land', licence: 'Made for the game', terms: 'https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md',
    address: 'https://togoodwealth.com', wording: 'An invented map, made for testing',
  },
  'blue-marble': {
    title: 'Blue Marble: Next Generation, with shaded relief and sea depths', licence: 'NASA, free to use with credit', terms: 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance',
    address: 'https://gibs.earthdata.nasa.gov', wording: 'Blue Marble: NASA Earth Observatory',
  },
  'black-marble': {
    title: 'VIIRS Black Marble, 2016', licence: 'NASA, free to use with credit', terms: 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance',
    address: 'https://gibs.earthdata.nasa.gov', wording: 'City lights: NASA Black Marble',
  },
  'viirs-clouds': {
    title: 'VIIRS true colour picture of 10 June 2023, for the clouds and the ice', licence: 'NASA, free to use with credit', terms: 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance',
    address: 'https://gibs.earthdata.nasa.gov', wording: 'Clouds: NASA Worldview, VIIRS',
  },
  'natural-earth': {
    title: 'Natural Earth coastlines, 1:10m', licence: 'Public domain', terms: 'https://www.naturalearthdata.com/about/terms-of-use/',
    address: 'https://www.naturalearthdata.com', wording: 'Coasts: Natural Earth',
  },
  'sentinel-2-2017': {
    title: 'Sentinel-2 cloudless 2017', ...CC_BY, address: EOX,
    wording: 'Sentinel-2 cloudless (https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2017), CC BY 4.0, colours changed',
  },
  'sentinel-2-2016': {
    title: 'Sentinel-2 cloudless 2016', ...CC_BY, address: EOX,
    wording: 'Sentinel-2 cloudless (https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0, colours changed',
  },
  'terrain-tiles': {
    title: 'Terrain Tiles', licence: 'Open, each source by its own terms', terms: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    address: 'https://registry.opendata.aws/terrain-tiles/',
    wording: 'Heights: Terrain Tiles by Mapzen, made from ETOPO1, GMTED2010 and SRTM (US Geological Survey and NOAA), and from data produced using Copernicus data and information funded by the European Union (EU-DEM layers) and Environment Agency copyright and/or database right 2015',
  },
  openstreetmap: {
    title: 'OpenStreetMap', licence: 'Open Database Licence 1.0', terms: 'https://opendatacommons.org/licenses/odbl/1-0/',
    address: 'https://www.openstreetmap.org/copyright', wording: 'Map data © OpenStreetMap contributors, ODbL',
  },
  'scotland-lidar': {
    title: 'Scottish Public Sector LiDAR, phase 2', licence: 'Open Government Licence 3.0', terms: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    address: 'https://remotesensingdata.gov.scot',
    wording: 'Contains Scottish Public Sector LiDAR data, Crown copyright, licensed under the Open Government Licence v3.0',
  },
}
