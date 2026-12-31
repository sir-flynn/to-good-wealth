// Brings together what a map is made from, laid out on the map's own squares, true north at the top.
import { fromEarth, toEarth } from '../../../src/world/maps/where.ts'
import { canopyNear, coverOn } from './cover.mjs'
import { LEVELS, SIZE, pictureYear } from './levels.mjs'
import { spotOf } from './shelf.mjs'

/** Metres each way that a place's own trees are looked for, a metre to a dot. */
export const CROWNS = 1024

/** Where the middle of each dot of a map is on the earth. */
export const whereOn = (map, size = SIZE) => (x, y) => toEarth(map, (((x + 0.5) / size) * 2 - 1) * map.half, (1 - ((y + 0.5) / size) * 2) * map.half)

/** For where a map's outlines are taken: the map, and the places on it, which each have hedges and trees about them. */
export const outlinedFor = (map, sites) => [map, ...sites].map(spotOf).join('; ')

/**
 * `sites` are the places that use this map as their nearest. `picture` names a source of its own, where the usual one is no good.
 * With `still` nothing is fetched, and whatever is lacking is told of.
 */
export async function gather(map, { shelf, tiles, ask, sites = [], picture, size = SIZE, still = false }) {
  const { half, level, id } = map
  const { height, lights, picture: zoom } = LEVELS[level]
  const where = whereOn(map, size)
  const here = shelf.of(id, spotOf(map), { still })
  const scatter = function* () {
    for (let y = 0; y <= size; y += size / 128) for (let x = 0; x <= size; x += size / 128) yield where(Math.min(x, size - 1), Math.min(y, size - 1))
  }
  const lay = (name, source, z) => here.numbers(name, source === 'height' ? Float32Array : Uint8Array, async () => {
    const read = await tiles.sampler(source, z, scatter())
    const parts = source === 'height' ? 1 : 3
    const out = new (parts === 1 ? Float32Array : Uint8Array)(size * size * parts)
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dot = read(...where(x, y))
      for (let k = 0; k < parts; k++) out[i++] = dot[k]
    }
    return out
  })
  const source = zoom ? (picture ?? `sentinel${pictureYear(map, half)}`) : 'marble'
  const from = { source, colour: await lay(`colour-${source}`, source, zoom ?? 5), height: await lay('height', 'height', height) }
  from.surveys = await here.words('surveys', () => tiles.surveys(height, scatter()))
  from.lights = lights ? await lay('lights', 'lights', lights) : null
  // the widest two are drawn from the coast and the picture; reading a survey for them would mean most of a continent
  from.cover = level >= 3 ? await here.numbers('cover', Uint8Array, () => coverOn({ size, metres: (2 * half) / size, where, ask })) : null
  if (level === 6 && !map.plain) {
    from.osm = await shelf.of(id, outlinedFor(map, sites), { still }).words('osm', () => { throw new Error('has no outlines yet, or a place has been added or moved: run "outlines" first') })
    let survey
    const trees = () => (survey ??= canopyNear({ corners: [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]].map(([x, y]) => where(x, y)), ask }))
    from.canopy = await here.numbers('canopy', Uint8Array, async () => {
      const read = await trees()
      return read && grid(size, (x, y) => read(...where(x, y)))
    })
    // asked for by themselves, as a place may be added long after the map was made
    for (const site of sites) await shelf.of(site.id, spotOf(site), { still }).numbers('crowns', Uint8Array, async () => {
      const read = await trees()
      return read && grid(2 * CROWNS, (x, y) => read(...toEarth({ ...site, turn: 0 }, x + 0.5 - CROWNS, CROWNS - y - 0.5)))
    })
  }
  return from
}

function grid(size, read) {
  const out = new Uint8Array(size * size)
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++) out[i++] = read(x, y)
  return out
}

/** For every dot of `map`, the dot of `up` that shows the same ground. Worked out on a coarse grid, as it bends very little. */
export function dotsOn(map, up, size = SIZE, upSize = SIZE) {
  const few = 64
  const at = new Float64Array((few + 1) ** 2 * 2)
  for (let j = 0; j <= few; j++) for (let i = 0; i <= few; i++) {
    const [lat, lng] = toEarth(map, ((i / few) * 2 - 1) * map.half, (1 - (j / few) * 2) * map.half)
    const [x, y] = fromEarth(up, lat, lng)
    at[(j * (few + 1) + i) * 2] = ((x / up.half + 1) / 2) * upSize - 0.5
    at[(j * (few + 1) + i) * 2 + 1] = ((1 - y / up.half) / 2) * upSize - 0.5
  }
  return (x, y, out) => {
    const px = Math.min(few - 1e-9, Math.max(0, ((x + 0.5) / size) * few))
    const py = Math.min(few - 1e-9, Math.max(0, ((y + 0.5) / size) * few))
    const [i, j] = [Math.floor(px), Math.floor(py)]
    const [u, v] = [px - i, py - j]
    for (let k = 0; k < 2; k++) {
      const read = (a, b) => at[((j + b) * (few + 1) + i + a) * 2 + k]
      out[k] = (read(0, 0) * (1 - u) + read(1, 0) * u) * (1 - v) + (read(0, 1) * (1 - u) + read(1, 1) * u) * v
    }
    return out
  }
}
