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

it('knows EOX by its other addresses too', () => {
  for (const host of ['a.s2maps-tiles.eu', 's2maps.eu', 'tiles.maps.eox.at.']) {
    expect(() => allowed(tile('s2cloudless-2020_3857').replace('tiles.maps.eox.at', host)), host).toThrow('not one of EOX')
  }
  expect(allowed('https://nots2maps.eu/a.jpg')).toBe('https://nots2maps.eu/a.jpg')
})

it('refuses an address of EOX in any form but the two we know, whatever picture it names', () => {
  const wrong = tile('s2cloudless-2021_3857')
  for (const address of [
    `${wrong.replace('/wmts', '//wmts')}?layer=s2cloudless_3857`, `${wrong.replace('/wmts', '/WMTS')}?layer=s2cloudless_3857`,
    tile('s2cloudless_3857/..%2Fs2cloudless-2021_3857'), 'https://tiles.maps.eox.at/wms?layers=s2cloudless_3857',
  ]) expect(() => allowed(address), address).toThrow('does not say which')
  expect(() => allowed(asked('layer='))).toThrow('not one of EOX')
})

it('does not take a town in the name of a host or a folder for a point cloud, but finds one further up a path', () => {
  for (const fine of ['https://www.las-vegas.example/a.tif', 'https://a.example/get?from=https://www.las-vegas.example/a.tif', 'C:\\www.las-vegas.example\\a.tif', 'https://a.example/100%.tif']) expect(allowed(fine)).toBe(fine)
  for (const cloud of ['https://a.example/NN91.laz/content', 'https://a.example/get?NN91.laz', 'https://a.example/100%/NN91%2elaz']) expect(() => allowed(cloud), cloud).toThrow('point cloud')
})

it('can stand in the one gate of a downloader, for what it asks for and for where it is sent on to', () => {
  const gate = (address, from) => allowed(new URL(address, from))
  expect(gate(tile('s2cloudless_3857')).href).toBe(tile('s2cloudless_3857'))
  expect(() => gate('/wmts/1.0.0/s2cloudless-2020_3857/default/g/3/2/4.jpg', tile('s2cloudless_3857'))).toThrow('not one of EOX')
  expect(() => gate('NN91.laz', 'https://a.example/NN91.tif')).toThrow('point cloud')
})

it('is not put off by spaces, by an address with its beginning left off, or by another way of asking', () => {
  const wrong = tile('s2cloudless-2020_3857')
  for (const address of [` ${wrong}`, `\n${wrong}`, wrong.replace('https', 'ht\ntps')]) expect(() => allowed(address), address).toThrow('not one of EOX')
  for (const address of [wrong.slice('https:'.length), ` ${wrong.slice('https:'.length)}`, '\\\\tiles.maps.eox.at\\a']) expect(() => allowed(address), address).toThrow('how to ask')
  for (const scheme of ['ftp', 'ws']) expect(() => allowed(tile('s2cloudless_3857').replace('https', scheme)), scheme).toThrow('does not say which')
})

it('refuses a question to EOX with anything in it that we do not know', () => {
  for (const more of ['layer[]=s2cloudless-2020_3857', 'layer%20=s2cloudless-2020_3857', 'map=x']) expect(() => allowed(asked(`layer=s2cloudless-2017_3857&${more}`)), more).toThrow('does not say which')
  const whole = asked('version=1.0.0&layer=s2cloudless-2017_3857&style=default&format=image/jpeg&tilematrixset=g&tilematrix=3&tilerow=2&tilecol=4')
  expect(allowed(whole)).toBe(whole)
})

it('knows a point cloud by its other endings, by its folder, and however often its dot is written in code', () => {
  for (const cloud of ['https://a.example/a%252elaz', 'a.lazx', 'a.zlas', 'a.copc', 'a.e57', 'https://a.example/lidar/laz/a.zip', 'https://a.example/LAS/a.zip']) expect(() => allowed(cloud), cloud).toThrow('point cloud')
})
