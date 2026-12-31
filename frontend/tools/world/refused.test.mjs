import { expect, it } from 'vitest'
import { allowed } from './refused.mjs'

const tile = (layer) => `https://tiles.maps.eox.at/wmts/1.0.0/${layer}/default/GoogleMapsCompatible/3/2/4.jpg`
const asked = (query) => `https://tiles.maps.eox.at/wmts?service=WMTS&request=GetTile&${query}`

it('lets through the two pictures of EOX that may be used commercially', () => {
  for (const address of [tile('s2cloudless_3857'), tile('s2cloudless-2017_3857'), asked('layer=s2cloudless-2017_3857')]) expect(allowed(address)).toBe(address)
})

it.each(['s2cloudless-2018_3857', 's2cloudless-2020', 's2cloudless-2025_3857', 'terrain-light_3857', 'S2CLOUDLESS-2017_3857', 'constructor'])('refuses "%s" of EOX, however it is asked for', (layer) => {
  expect(() => allowed(tile(layer))).toThrow('not one of EOX')
  expect(() => allowed(asked(`LAYER=${layer}`))).toThrow('not one of EOX')
  expect(() => allowed(asked(`layers=s2cloudless_3857,${layer}`))).toThrow('not one of EOX')
  expect(() => allowed(`${tile('s2cloudless_3857')}?layer=${layer}`)).toThrow('not one of EOX')
  expect(() => allowed(tile(layer).replace('tiles.', 'b.tiles.'))).toThrow('not one of EOX')
})

it('refuses an address of EOX that names no picture, or that steps back out of one', () => {
  expect(() => allowed('https://tiles.maps.eox.at/map')).toThrow('does not say which')
  expect(() => allowed(tile('s2cloudless_3857/../s2cloudless-2021_3857'))).toThrow('not one of EOX')
})

it('refuses the point clouds of the Scottish survey, by address or by name, and lets its height grids through', () => {
  const store = 'https://srsp-open-data.s3.eu-west-2.amazonaws.com/lidar/phase-2'
  for (const cloud of [`${store}/laz/NN91_4PPM_LAZ_PHASE2.laz`, `${store}/las/NN91.LAS`, `${store}/NN91.copc.laz`, `${store}/NN91.laz.zip`, `${store}/get?file=NN91%2Elaz`, 'C:\\survey\\NN91.laz', 'NN91.las']) {
    expect(() => allowed(cloud), cloud).toThrow('may not be used commercially')
  }
  for (const grid of [`${store}/dsm/NN91_1M_DSM_PHASE2.tif`, 'NN91_1M_DTM_PHASE2.tif', 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/250/160.png']) expect(allowed(grid)).toBe(grid)
})
