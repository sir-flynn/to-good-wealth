// The only places a map or an outline may come from. A new one is added here on purpose, once its terms have been read.
// Never: Google, in any form; Sentinel-2 cloudless of 2018 or later, which may not be used commercially; Scottish LiDAR phase 2 point clouds
// (LAS or LAZ), which are under a non-commercial licence; GlobalBuildingAtlas heights. refused.mjs turns away the two that lie beside files we use.
const CC_BY = { licence: 'Creative Commons Attribution 4.0', terms: 'https://creativecommons.org/licenses/by/4.0/' }
const EOX = 'https://cloudless.eox.at'

export const APPROVED = {
  invented: {
    title: 'An invented land', licence: 'Made for the game', terms: 'https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md',
    address: 'https://togoodwealth.com', wording: 'An invented map, made for testing',
  },
  'blue-marble': {
    title: 'Blue Marble: Next Generation, with shaded relief and sea depths', licence: 'NASA, free to use with credit', terms: 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance',
    address: 'https://gibs.earthdata.nasa.gov', wording: "Blue Marble: NASA Earth Observatory. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).",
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
    address: 'https://www.naturalearthdata.com', wording: 'Coasts: Made with Natural Earth',
  },
  'sentinel-2-2017': {
    title: 'Sentinel-2 cloudless 2017', ...CC_BY, address: EOX,
    wording: 'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2017), CC BY 4.0, colours changed',
  },
  'sentinel-2-2016': {
    title: 'Sentinel-2 cloudless 2016', ...CC_BY, address: EOX,
    wording: 'EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0, colours changed',
  },
  // Names only what Scotland's tiles were made from. Each tile says so in its x-amz-meta-x-imagery-sources header: other countries need
  // an entry of their own, with more credits (England's is Environment Agency copyright and/or database right 2015).
  'terrain-tiles': {
    title: 'Terrain Tiles', licence: 'Open, each source by its own terms', terms: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    address: 'https://registry.opendata.aws/terrain-tiles/',
    wording: 'Heights: Terrain Tiles by Mapzen, changed for the game. Global ETOPO1 terrain data: U.S. National Oceanic and Atmospheric Administration. GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Produced using Copernicus data and information funded by the European Union - EU-DEM layers.',
  },
  openstreetmap: {
    title: 'OpenStreetMap', licence: 'Open Database Licence 1.0', terms: 'https://opendatacommons.org/licenses/odbl/1-0/',
    address: 'https://www.openstreetmap.org/copyright', wording: 'Map data © OpenStreetMap contributors, available under the Open Database License (ODbL)',
  },
  'scotland-lidar': {
    title: 'Scottish Public Sector LiDAR, phase 2, height grids (DSM and DTM)', licence: 'Open Government Licence 3.0', terms: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    address: 'https://remotesensingdata.gov.scot',
    wording: 'Copyright Scottish Government and SEPA (2014). Licensed under the Open Government Licence v3.0. Heights changed.',
  },
}
