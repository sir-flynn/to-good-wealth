// Draws outlines on to a map's own squares: the coast on the wide levels, and streets, roofs and greens on the nearest.
import { createRequire } from 'node:module'
import { EARTH, fromEarth } from '../../../src/world/maps/where.ts'
import { sharp } from './sharp.mjs'

const paint = (size, body, before = '') => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${before}${body}</svg>`), { unlimited: true })
export const drawn = (size, body, before) => paint(size, body, before).ensureAlpha().raw().toBuffer()

let coast
/** Natural Earth's land, 1:10m, as rings of longitude and latitude. */
function landRings() {
  if (coast) return coast
  const page = createRequire(new URL('../../../package.json', import.meta.url))
  const shapes = page('world-atlas/land-10m.json')
  const { features } = page('topojson-client').feature(shapes, shapes.objects.land)
  coast = features.flatMap(({ geometry: { type, coordinates } }) => (type === 'Polygon' ? [coordinates] : coordinates)).flat()
  return coast
}

/** How much of each dot is sea, 0 to 255. */
export async function chartedSea(map, size) {
  const reach = map.half * 1.6
  const far = Math.PI * EARTH * 0.93 // beyond this the far side of the world would turn inside out
  const paths = []
  for (const ring of landRings()) {
    let near = false
    const points = ring.map(([lng, lat]) => {
      const [x, up] = fromEarth(map, lat, lng)
      const away = Math.hypot(x, up)
      if (away < reach) near = true
      const k = away > far ? far / away : 1
      return `${(((x * k) / map.half + 1) / 2 * size).toFixed(1)} ${((1 - (up * k) / map.half) / 2 * size).toFixed(1)}`
    })
    if (near) paths.push(`M${points.join('L')}Z`)
  }
  return paint(size, `<rect width="100%" height="100%" fill="#fff"/><path fill-rule="evenodd" d="${paths.join('')}"/>`).removeAlpha().extractChannel(0).raw().toBuffer()
}

/** Writes metres from the middle as dots of the picture. */
export const penFor = (size, half) => {
  const k = size / 2 / half
  return {
    k,
    points: (line) => {
      const out = []
      for (let i = 0; i < line.length; i += 2) out.push(`${((line[i] + half) * k).toFixed(2)},${((line[i + 1] + half) * k).toFixed(2)}`)
      return out.join(' ')
    },
  }
}
