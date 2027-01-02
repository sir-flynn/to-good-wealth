// Makes a place's own pack: the shape of the ground, what stands and grows on it, and its streets, in metres about the place.
import { lieOf, onMap } from '../../../src/world/maps/where.ts'
import { packSite } from '../pack.mjs'
import { treesOf, withoutHouses } from './estates.mjs'
import { KIND } from './cover.mjs'
import { reader } from './fields.mjs'
import { saltIn, shoreOn } from './grade.mjs'
import { CROWNS } from './gather.mjs'
import { homesAbout, hushed, inside, withoutHomes } from './homes.mjs'
import { heightOf, heightTold, sortOut } from './osm.mjs'

const REACH = { buildings: 800, lines: 1050, trees: 950, hedges: 500 }
const MOST = { trees: 9000, buildings: 3500 }
const round = (value, digits = 1) => Number(value.toFixed(digits))
const base64 = (numbers, Kind) => Buffer.from(new Kind(numbers).buffer).toString('base64')

/** Lines of the grid of heights, close together near the middle, as the approved hotel's. */
export function gridLines(reach = 11_500) {
  const half = [0]
  let step = 9
  while (half.at(-1) < 180) half.push(half.at(-1) + 9)
  while (half.at(-1) < 1000) half.push(half.at(-1) + (step *= 1.085))
  step = 95
  while (half.at(-1) + step < reach) {
    half.push(half.at(-1) + step)
    step *= 1.19
  }
  return [...half.slice(1).reverse().map((value) => -value), ...half].map((value) => round(value))
}

const areaOf = (ring) => {
  let sum = 0
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) sum += ring[j] * ring[i + 1] - ring[i] * ring[j + 1]
  return Math.abs(sum) / 2
}

/** The building that a place is named for: the very thing it was found by, or the one that stands on the spot. */
const mainOf = (built, { near }) => built.find(({ id }) => id === near?.id) ?? built.find(({ ring }) => inside(ring, 0, 0))

/** Reads the ground about a place from the nearest of its maps that reaches there. `layers` are { map, height, cover }, nearest first. */
export function groundAbout(site, layers) {
  const spots = layers.map(({ map, height, cover }) => {
    const size = Math.sqrt(height.length)
    const wet = Float32Array.from(cover, (kind, i) => (kind === KIND.water || (kind === KIND.none && height[i] < 12) ? 1 : 0))
    return { map, size, lie: lieOf(map, { ...site, turn: 0 }), at: reader(height, size, size), salt: saltIn(wet, height, size, shoreOn(map.half)) }
  })
  const find = (x, z) => {
    for (const { map: { half }, size, lie, at, salt } of spots) {
      const [right, down] = onMap(lie, x, z)
      if (Math.max(Math.abs(right), Math.abs(down)) > half * 0.98) continue
      return { at, salt, size, px: ((right / half + 1) / 2) * size - 0.5, py: ((down / half + 1) / 2) * size - 0.5 }
    }
    throw new Error(`${site.id} looks beyond its maps`)
  }
  return {
    height(x, z) {
      const { at, px, py } = find(x, z)
      return at(px, py)
    },
    sea(x, z) {
      const { salt, size, px, py } = find(x, z)
      return salt[Math.round(Math.max(0, py)) * size + Math.round(Math.max(0, px))] > 0.5
    },
  }
}

/** Tree tops: dots higher than all those near them, as x, z, height and reach, all in metres. */
export function crownsIn(canopy, { size = 2 * CROWNS, clear = () => true, reach = REACH.trees, most = MOST.trees } = {}) {
  const even = new Float32Array(canopy.length)
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    let sum = 0
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) sum += canopy[(y + b) * size + x + a]
    even[y * size + x] = sum / 9
  }
  const found = []
  for (let y = 8; y < size - 8; y++) for (let x = 8; x < size - 8; x++) {
    const tall = even[y * size + x]
    if (tall < 2.2) continue
    const apart = tall > 18 ? 4 : tall > 9 ? 3 : 2
    let top = true
    for (let b = -apart; b <= apart && top; b++) for (let a = -apart; a <= apart; a++) {
      const other = even[(y + b) * size + x + a]
      if (other > tall || (other === tall && (b < 0 || (b === 0 && a < 0)))) {
        top = false
        break
      }
    }
    if (!top) continue
    const [px, pz] = [x + 0.5 - size / 2, y + 0.5 - size / 2]
    const far = Math.hypot(px, pz)
    if (far > reach || (far > 560 && tall < 6) || !clear(px, pz)) continue
    let wide = 0
    for (let i = 0; i < 8; i++) {
      let r = 1
      while (r < 7 && even[Math.round(y + Math.sin((i * Math.PI) / 4) * r) * size + Math.round(x + Math.cos((i * Math.PI) / 4) * r)] > tall * 0.45) r++
      wide += r / 8
    }
    found.push([px, pz, tall, Math.max(0.9, wide), far])
  }
  // all of them close by, and evenly fewer farther off, so that a forest does not end in a line
  found.sort((a, b) => a[4] - b[4])
  const near = found.filter((tree) => tree[4] < 260).slice(0, most)
  const rest = found.filter((tree) => tree[4] >= 260)
  const every = Math.max(1, rest.length / Math.max(1, most - near.length))
  return [...near, ...rest.filter((_, i) => Math.floor(i / every) !== Math.floor((i - 1) / every)).slice(0, most - near.length)].map((tree) => tree.slice(0, 4))
}

const KINDS = [['holy', /church|cathedral|chapel|mosque|temple|monastery|shrine/], ['work', /industrial|warehouse|hangar|garage|shed|barn|farm|greenhouse/], ['offices', /office|commercial|retail|public|government|university|hospital|school|civic|college/], ['flats', /apartments|hotel|dormitory/], ['house', /house|detached|terrace|bungalow|residential|cabin|villa/]]
const kindOf = (building) => KINDS.find(([, fits]) => fits.test(building))?.[0] ?? 'other'
const ROOFS = ['flat', 'gabled', 'hipped', 'pyramidal', 'dome', 'onion', 'skillion', 'mansard', 'round']

/** `homes` are private homes about here: nothing is told of them or of their neighbours. Of the `estates` only what withoutHouses lets through is. */
export function makeSite(site, { maps, layers, surveys, osm, crowns, homes = [], estates = [] }) {
  const { id, lat, lng, look, width } = site
  const about = { lat, lng, turn: 0 }
  const ground = groundAbout(site, layers)
  const datum = round(ground.height(0, 0))
  const near = homesAbout(about, homes)
  const kept = osm && withoutHouses(withoutHomes(osm, homes), estates)
  const found = kept && sortOut(kept, about)
  const within = (line, reach, from = 0) => {
    for (let i = from; i < line.length; i += 2) if (Math.hypot(line[i], line[i + 1]) < reach) return true
    return false
  }
  const tenth = (line) => line.map((value) => round(value))
  const built = (found?.buildings ?? []).filter(({ ring }) => ring.length >= 6 && Math.hypot(ring[0], ring[1]) < REACH.buildings)
    .sort((a, b) => Math.hypot(a.ring[0], a.ring[1]) - Math.hypot(b.ring[0], b.ring[1])).slice(0, MOST.buildings)
  const pools = (found?.water ?? []).filter(([outer]) => within(outer, REACH.lines))
  const levels = pools.map(([outer]) => {
    const heights = []
    for (let i = 0; i < outer.length; i += 2) if (Math.max(Math.abs(outer[i]), Math.abs(outer[i + 1])) < 11_000) heights.push(ground.height(outer[i], outer[i + 1]))
    return round(heights.sort((a, b) => a - b)[Math.floor(heights.length * 0.1)] - datum, 2)
  })

  const axis = gridLines()
  const metres = []
  let sea = false
  for (const z of axis) for (const x of axis) {
    let y = ground.height(x, z) - datum
    if (ground.sea(x, z)) {
      y = -datum - 2
      sea = true
    }
    if (Math.max(Math.abs(x), Math.abs(z)) < 1100) pools.forEach(([outer, ...islands], i) => {
      if (inside(outer, x, z) && !islands.some((ring) => inside(ring, x, z))) y = Math.min(y, levels[i] - 1.2)
    })
    metres.push(y)
  }
  const most = metres.reduce((top, value) => Math.max(top, Math.abs(value)), 0)
  const per = [20, 10, 5].find((each) => most * each < 32_000)

  const layersOut = {
    survey: {
      sources: [...surveys, 'worldcover', ...(found ? ['openstreetmap'] : [])],
      data: {
        datum, cx: axis, cz: axis, per, h: base64(metres.map((value) => Math.round(value * per)), Int16Array), trees: '',
        ...(sea ? { sea: round(-datum, 2) } : {}),
        buildings: built.map(({ ring }) => {
          const heights = []
          for (let i = 0; i < ring.length; i += 2) heights.push(ground.height(ring[i], ring[i + 1]))
          heights.sort((a, b) => a - b)
          return [round(heights[0] - datum), round(heights[heights.length >> 1] - datum)]
        }),
        water: levels,
      },
    },
  }
  if (found) {
    const main = site.tall && mainOf(built, site)
    const heights = built.map((each) => (each === main ? heightTold(site.tall) : heightOf(each.tags, site.usual, Math.sqrt(areaOf(each.ring)))))
    const areas = Object.entries(found.areas).map(([kind, all]) => [kind, all.filter(([outer]) => within(outer, REACH.lines))]).filter(([, all]) => all.length)
    const holes = areas.map(([kind, all]) => [kind, all.flatMap(([, ...cut], i) => cut.map((ring) => [i, ...tenth(ring)]))]).filter(([, cut]) => cut.length)
    const yards = built.flatMap((each, i) => each.yards.filter((ring) => ring.length >= 6).map((ring) => [i, ...tenth(ring)]))
    layersOut.osm = {
      sources: ['openstreetmap'],
      data: {
        buildings: built.map(({ ring }) => tenth(ring)),
        heights: heights.map(({ ridge, eaves, guess }) => [round(ridge), round(eaves), guess]),
        ...(yards.length ? { yards } : {}),
        kinds: built.map(({ tags }) => kindOf(tags.building)),
        roofs: built.map(({ tags }) => (ROOFS.includes(tags['roof:shape']) ? tags['roof:shape'] : '')),
        water: pools.map((rings) => rings.map(tenth)),
        areas: Object.fromEntries(areas.map(([kind, all]) => [kind, all.map(([outer]) => tenth(outer))])),
        ...(holes.length ? { holes: Object.fromEntries(holes) } : {}),
        lines: found.lines.filter((line) => within(line, REACH.lines, 2)).map(tenth),
        hedges: found.hedges.filter((line) => within(line, REACH.hedges)).map(tenth),
        coast: found.coast.filter((line) => within(line, REACH.lines)).map(tenth),
      },
    }
  }
  if (crowns && found) {
    const boxes = built.map(({ ring, yards }) => {
      const xs = ring.filter((_, i) => i % 2 === 0)
      const zs = ring.filter((_, i) => i % 2)
      return [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...zs) - 2, Math.max(...zs) + 2, ring, yards]
    })
    const clear = (x, z) => !boxes.some(([west, east, north, south, ring, yards]) => x > west && x < east && z > north && z < south && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => inside(ring, x + a, z + b)) && !yards.some((yard) => inside(yard, x, z)))
      && !hushed(near, x, z)
    const trees = crownsIn(treesOf(crowns, about, { size: 2 * CROWNS, step: 1, sites: estates, osm: kept, lines: found.lines }), { clear })
    layersOut.canopy = {
      sources: ['canopy-height', 'openstreetmap', ...surveys],
      data: { trees: base64(trees.flatMap(([x, z, tall, wide]) => [x * 10, z * 10, (ground.height(x, z) - datum) * 20, tall * 20, wide * 50, 50].map(Math.round)), Int16Array) },
    }
  }
  return packSite({ id, maps: ['world', ...maps], lat, lng, turn: 0, look, width, layers: layersOut })
}
