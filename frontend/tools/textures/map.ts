import { type GeoPermissibleObjects, geoArea, geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import coarse from 'world-atlas/land-110m.json'
import fine from 'world-atlas/land-50m.json'

export type LandAtlas = Topology<{ land: GeometryCollection }>

/** Paths are drawn once at this width and scaled to each picture. */
const WIDTH = 4096
const SEA = '#36234a'
const SHELF = 'rgba(126, 98, 150, 0.2)'
const GRID = '#5a4270'
const GROUND = '#bba4b8'
const SHORE = '#d9ab84'
const TROPIC = 23.4366

export type Layer = [mode: 'fill' | 'stroke', path: Path2D, colour: string, line?: number]

export function drawMap(width: number, ground: string, layers: Layer[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = width / 2
  const context = canvas.getContext('2d')
  if (context) {
    context.save()
    context.scale(width / WIDTH, width / WIDTH)
    context.lineJoin = 'bevel'
    context.fillStyle = ground
    context.fillRect(0, 0, WIDTH, WIDTH / 2)
    for (const [mode, path, colour, line = 1] of layers) {
      context.fillStyle = context.strokeStyle = colour
      context.lineWidth = line
      context[mode](path)
    }
    context.restore()
  }
  return canvas
}

const parallel = (lat: number): GeoPermissibleObjects =>
  ({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [i * 5 - 180, lat]) })

/** The land of an atlas. Rounding has turned a few of its smallest islands inside out, and those would cover the whole sea. */
export function landOf(atlas: LandAtlas): GeoPermissibleObjects {
  const polygons = feature(atlas, atlas.objects.land).features.flatMap(({ geometry }) =>
    (geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : []))
  const rightWayRound = polygons.filter(coordinates => geoArea({ type: 'Polygon', coordinates }) < 2 * Math.PI)
  return { type: 'MultiPolygon', coordinates: rightWayRound }
}

/** The world's land as a path, with the lines a globe carries. */
export function outlines(land: GeoPermissibleObjects) {
  const projection = geoEquirectangular().translate([WIDTH / 2, WIDTH / 4]).scale(WIDTH / (2 * Math.PI)).precision(0.1)
  const draw = geoPath(projection)
  const trace = (shape: GeoPermissibleObjects) => new Path2D(draw(shape) ?? '')
  return {
    land: trace(land),
    grid: trace(geoGraticule10()),
    circles: [0, TROPIC, -TROPIC].map(lat => trace(parallel(lat))),
  }
}

/** Pale stone continents set into a dark stone sea, with a bronze shoreline and paler shallows round the coasts. */
export const colours = (width: number, { land, grid, circles }: ReturnType<typeof outlines>, shallows = [42, 24, 11]) => drawMap(width, SEA, [
  ...shallows.map((line): Layer => ['stroke', land, SHELF, line]),
  ['stroke', grid, GRID, 2.2],
  ...circles.map((circle): Layer => ['stroke', circle, SHORE, 2]),
  ['fill', land, GROUND],
  ['stroke', land, SHORE, 2.6],
])

export function globe() {
  const detailed = outlines(landOf(fine as unknown as LandAtlas))
  return {
    'globe': colours(4096, detailed),
    'globe-small': colours(2048, outlines(landOf(coarse as unknown as LandAtlas))),
    'globe-bump': drawMap(2048, '#000', [['fill', detailed.land, '#fff']]),
    'globe-rough': drawMap(1024, '#4a4a4a', [['fill', detailed.land, '#c0c0c0']]),
  }
}
