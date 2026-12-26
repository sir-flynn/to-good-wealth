import { type GeoPermissibleObjects, geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import coarse from 'world-atlas/land-110m.json'
import fine from 'world-atlas/land-50m.json'

type LandAtlas = Topology<{ land: GeometryCollection }>

/** Paths are drawn once at this width and scaled to each picture. */
const WIDTH = 4096
const SEA = '#36234a'
const SHELF = 'rgba(126, 98, 150, 0.2)'
const GRID = '#5a4270'
const GROUND = '#bba4b8'
const SHORE = '#d9ab84'
const TROPIC = 23.4366

type Layer = [mode: 'fill' | 'stroke', path: Path2D, colour: string, line?: number]

function drawMap(width: number, ground: string, layers: Layer[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = width / 2
  const context = canvas.getContext('2d')
  if (context) {
    context.scale(width / WIDTH, width / WIDTH)
    context.lineJoin = 'bevel'
    context.fillStyle = ground
    context.fillRect(0, 0, WIDTH, WIDTH / 2)
    for (const [mode, path, colour, line = 1] of layers) {
      context.fillStyle = context.strokeStyle = colour
      context.lineWidth = line
      context[mode](path)
    }
  }
  return canvas
}

const parallel = (lat: number): GeoPermissibleObjects =>
  ({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [i * 5 - 180, lat]) })

/** The world's land as a path, with the lines a globe carries. */
function outlines(atlas: LandAtlas) {
  const projection = geoEquirectangular().translate([WIDTH / 2, WIDTH / 4]).scale(WIDTH / (2 * Math.PI)).precision(0.1)
  const draw = geoPath(projection)
  const trace = (shape: GeoPermissibleObjects) => new Path2D(draw(shape) ?? '')
  return {
    land: trace(feature(atlas, atlas.objects.land)),
    grid: trace(geoGraticule10()),
    circles: [0, TROPIC, -TROPIC].map(lat => trace(parallel(lat))),
  }
}

/** Pale stone continents set into a dark stone sea, with a bronze shoreline and paler shallows round the coasts. */
const colours = (width: number, { land, grid, circles }: ReturnType<typeof outlines>) => drawMap(width, SEA, [
  ...[42, 24, 11].map((line): Layer => ['stroke', land, SHELF, line]),
  ['stroke', grid, GRID, 2.2],
  ...circles.map((circle): Layer => ['stroke', circle, SHORE, 2]),
  ['fill', land, GROUND],
  ['stroke', land, SHORE, 2.6],
])

export function globe() {
  const detailed = outlines(fine as unknown as LandAtlas)
  return {
    'globe': colours(4096, detailed),
    'globe-small': colours(2048, outlines(coarse as unknown as LandAtlas)),
    'globe-bump': drawMap(2048, '#000', [['fill', detailed.land, '#fff']]),
    'globe-rough': drawMap(1024, '#4a4a4a', [['fill', detailed.land, '#c0c0c0']]),
  }
}
