import type { Site } from '../../maps/site'
import type { PlaceDetail } from '../detail'
import { Kit } from '../kit/building/Kit'
import type { Raised } from '../kit/building/Faces'
import { lampLight } from '../kit/lamps'
import { layGround } from '../kit/land/ground'
import { parkCars, plainCar } from '../kit/land/parked'
import { coarser, readSurvey, type Survey, wholeNumbers } from '../kit/land/survey'
import { type Found, plantTrees, type Wood } from '../kit/land/trees'
import { buildVillage } from '../kit/land/village'
import { layWater } from '../kit/land/water'
import { Collector, type Frame, type Model, type Spare } from '../kit/parts'
import { type Finesse, laurel } from '../kit/plants/crowns'
import { grow, type Kind } from '../kit/plants/kinds'
import { chance, type Random } from '../kit/random'
import { toBuilding, toMap } from './axes'
import { FLAG, saltire } from './flag'
import { fountain } from './garden/fountain'
import { furniture, lampPosts } from './garden/furniture'
import { hedges } from './garden/hedges'
import { planting } from './garden/planting'
import { gardenWalls } from './garden/walls'
import { hotelGround, lawnEdge, letDown } from './ground'
import { cars, guests } from './guests'
import { buildHouse } from './house'
import { planOf } from './plan'

const SEE_THROUGH = ['glassroof', 'window']
/** From farther than this a tree is a few dots, and the plainest crown is enough. */
const PLAIN_BEYOND = { close: 650, near: 300 }

/** Metres from the middle within which the ground is always drawn as finely as it was surveyed. */
const GARDENS_REACH = 220

const fromKit = (to: Collector, raised: Raised[], frame: Frame, spare?: Spare, rename: Record<string, string> = {}) => {
  for (const { group, finish, shape } of raised) {
    to.add(shape, { name: `${group} ${finish}`, frame, finish: rename[finish] ?? finish, casts: !SEE_THROUGH.includes(finish), receives: true, spare })
  }
}

/** The survey shows a bank of evergreens along either side of the avenue, as the photographs do. */
function avenueBank({ x, z, y, h, r }: Found, random: Random): Found[] | null {
  const [u, v] = toBuilding(x, z)
  if (!(u > -126 && u < -50 && v > 47 && v < 100 && h < 10.5)) return null
  const count = Math.max(2, Math.round(r / 1.7))
  return Array.from({ length: count }, (_, i) => {
    const along = u + (i - (count - 1) / 2) * 3.1 + random() * 0.8
    const [px, pz] = toMap(along, (v < 70 ? Math.min(v, 53.6) : Math.max(v, 83.4)) + (random() - 0.5) * 1.8)
    return { x: px, z: pz, y, h: Math.min(h, 6.4) * (0.78 + random() * 0.24), r: 2.7 + random() * 0.7 }
  })
}

const wood = (share: number): Wood => ({
  random: chance(11), middle: [30, 90], share, bank: avenueBank,
  close({ x, z }) {
    const [u, v] = toBuilding(x, z)
    return Math.hypot(u - 140, v - 320) < 50 // by the loch
  },
  bare({ x, z, h }) {
    const [u, v] = toBuilding(x, z)
    return (u > -130 && u < 0 && v > 58 && v < 79) || (u > -60 && u < 135 && v > 78 && v < 137 && h < 5) || (u > 33 && u < 51 && v > 100 && v < 150) || (u > 77 && u < 104 && v > 44 && v < 98)
  },
})

function shapeOfTree(to: Collector, kind: Kind, finesse: Finesse) {
  if (kind === 'laurel' && finesse === 2) return to.shape('laurel', laurel)
  const tree = kind === 'laurel' ? 'bush' : kind
  return to.shape(`${tree} ${finesse}`, () => grow(tree, finesse))
}

function land(to: Collector, site: Site, survey: Survey, detail: PlaceDetail) {
  const ground = hotelGround(survey)
  const level = detail.ground === 1 ? survey : coarser(survey, GARDENS_REACH, detail.ground)
  to.add(layGround(level), { name: 'ground', frame: 'map', finish: 'earth', receives: true })
  to.add(lawnEdge(), { name: 'lawn edge', frame: 'map', finish: 'earth', receives: true })
  for (const each of site.water) to.add(layWater(each), { name: 'loch', frame: 'map', finish: 'water', receives: true })
  fromKit(to, buildVillage(site, chance(7)), 'map', undefined, { window: 'neighbourWindow' })
  if (detail.garden === 'whole') to.crowd(to.shape('plain car', plainCar), parkCars(site, ground, chance(31)), { name: 'parked cars', frame: 'map', finish: 'paint', casts: true, receives: true, spare: 'detail' })
  for (const { kind, ring, stands } of plantTrees(wholeNumbers(site.trees), ground, wood(detail.trees))) {
    const at = ring === 2 ? 'close' : ring === 1 ? 'near' : 'far'
    const finesse = detail.crowns[at]
    const plainer = at !== 'far' && kind !== 'laurel' && finesse !== detail.plain
    to.crowd(shapeOfTree(to, kind, finesse), stands, {
      name: `trees ${kind}${ring}`, frame: 'map', finish: 'leaves', casts: at !== 'far', receives: true, wood: at !== 'close', ...(at === 'far' && { spare: 'wood' }),
      ...(plainer && { afar: { shape: shapeOfTree(to, kind, detail.plain), beyond: PLAIN_BEYOND[at] } }),
    })
  }
  return ground
}

/** The Gleneagles Hotel and all that stands round it, from its survey, its map and its photographs. */
export function buildModel(site: Site, detail: PlaceDetail): Model {
  const to = new Collector()
  const at = planOf(land(to, site, letDown(readSurvey(site)), detail))
  fromKit(to, buildHouse(detail.mouldings), 'building')
  const k = new Kit(chance(5))
  k.group = 'garden'
  const steps = gardenWalls(k, at)
  fountain(k, at)
  const lamps = lampPosts(k, at, steps)
  const whole = detail.garden === 'whole'
  if (whole) furniture(k, at)
  const { tufts, flowers } = hedges(k, at)
  fromKit(to, k.raise(), 'building')
  planting(to, at, shapeOfTree(to, 'bush', detail.crowns.close), whole, whole ? tufts : [], whole ? flowers : [])
  lampLight(to, at, lamps)
  if (whole) guests(to, at)
  fromKit(to, cars(at), 'building', 'detail')
  to.crowd(to.shape('saltire', saltire), [FLAG], { name: 'saltire', frame: 'building', finish: 'flag', casts: true })
  return to.model
}
