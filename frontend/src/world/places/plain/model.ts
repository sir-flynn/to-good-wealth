import { RingGeometry } from 'three'
import type { Site } from '../../maps/site'
import type { PlaceDetail } from '../detail'
import type { Raised, Spot } from '../kit/building/Faces'
import { buildMade } from '../built/around'
import type { Made } from '../built/kind'
import { Kit } from '../kit/building/Kit'
import { type Lamp, lampLight } from '../kit/lamps'
import { layGround } from '../kit/land/ground'
import { kerbCars, parkCars, plainCar } from '../kit/land/parked'
import { alongLine } from '../kit/land/rows'
import { coarser, type Ground, readSurvey, wholeNumbers } from '../kit/land/survey'
import { putTrees } from '../kit/land/planting'
import { type Found, type Grove, plantTrees, type Wood } from '../kit/land/trees'
import { layWater } from '../kit/land/water'
import { Collector, type Frame, type Model, trianglesOf } from '../kit/parts'
import { chance } from '../kit/random'
import { fromGeometry, shapeOf, values } from '../kit/shape'
import { fitted } from './fewer'
import { buildOurs } from './ours'
import { ownBuilding } from './own'
import { buildTown } from './town'
import { AFLOAT, type Told } from './told'
import type { Standing } from './view'

const SEE_THROUGH = ['glassroof', 'window', 'pool']
/** Metres behind whoever arrives that are kept free of trees, as they come in low there. */
const COMING = 60
/** Metres from the middle within which the ground is always drawn as finely as it was surveyed. */
const FINE_GROUND = 220
const SEA_REACH = 24_000
/** Far off, houses are few dots high. The smallest screens leave out the smallest of them there. */
const SMALL = { beyond: 700, area: 140 }
const [LAMP_EVERY, LAMPS_WITHIN] = [26, 230]
const [CARS_WITHIN, MOST_CARS, HEDGES_WITHIN] = [220, 160, 300]

/** A number of its own for each place, so that no two of our houses are alike. */
const seedOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)

const fromKit = (to: Collector, raised: Raised[], frame: Frame) => {
  for (const { group, finish, shape } of raised) to.add(shape, { name: `${group} ${finish}`, frame, finish, casts: !SEE_THROUGH.includes(finish), receives: true })
}

/** Lamps along the streets nearby, on the side away from the road. */
function streetLamps(site: Site, { ground, others, own }: Standing, most: number): Lamp[] {
  const lamps: Lamp[] = []
  const near = [...others, ...(own ? [own] : [])].filter(({ middle }) => Math.hypot(...middle) < LAMPS_WITHIN + 40)
  const taken = (u: number, v: number) => near.some(({ outline }) => outline.some(([x, z], i) => {
    const [p, q] = outline[(i + 1) % outline.length]
    const t = Math.min(1, Math.max(0, ((u - x) * (p - x) + (v - z) * (q - z)) / ((p - x) ** 2 + (q - z) ** 2)))
    return Math.hypot(u - x - t * (p - x), v - z - t * (q - z)) < 0.9
  }))
  for (const [width, , ...line] of site.lines) {
    if (width < 5) continue
    let left = LAMP_EVERY / 2
    let side = 1
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4)
      const long = Math.hypot(bx - ax, bz - az)
      for (; left < long; left += LAMP_EVERY, side = -side) {
        const [p, q] = [(bx - ax) / long, (bz - az) / long]
        const [u, v] = [ax + p * left - q * side * (width / 2 + 1), az + q * left + p * side * (width / 2 + 1)]
        if (Math.hypot(u, v) < LAMPS_WITHIN && !taken(u, v) && !lamps.some((each) => Math.hypot(each.u - u, each.v - v) < 12)) lamps.push({ u, v, y: ground(u, v) + 4.6, round: false })
      }
      left -= long
    }
  }
  return lamps.sort((a, b) => Math.hypot(a.u, a.v) - Math.hypot(b.u, b.v)).slice(0, most)
}

/** The trees of the survey, each where and as it stands. */
function growing(site: Site, told: Told, stand: Standing, detail: PlaceDetail, made: boolean): Grove[] {
  const { ground, eye, way, width, own } = stand
  const across: Spot = [way[1], -way[0]]
  const wood: Wood = {
    random: chance(11), middle: [0, 0], share: detail.trees, firs: told.firs ?? 0.12, mix: told.trees, close: () => false, bank: () => null,
    bare({ x, z, r }: Found) {
      const along = x * way[0] + z * way[1]
      const aside = Math.abs(x * across[0] + z * across[1])
      if (made) return false // it has said what it covers
      if (Math.hypot(x, z) < (own ? 0 : width * 0.42) + r) return true
      // nothing stands between whoever arrives and what they came to see, nor in the last of their way through the air
      const far = Math.hypot(eye.x, eye.z) + 10
      return along > 0 && (along < far ? aside < r + 3 + along * 0.45 : along < far + COMING && aside < r + 12)
    },
  }
  return plantTrees(wholeNumbers(site.trees), ground, wood)
}

/** A sheet of water out to the haze, a little finer near the place so that the haze lies evenly on it. */
function sea(y: number) {
  const lines = [-SEA_REACH, -6000, -1500, -300, 0, 300, 1500, 6000, SEA_REACH]
  const n = lines.length
  const position = lines.flatMap((z) => lines.flatMap((x) => [x, y, z]))
  const index = lines.flatMap((_, j) => lines.flatMap((_, i) => (i < n - 1 && j < n - 1 ? [j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1] : [])))
  return shapeOf({ position: values(position, 3), normal: values(lines.flatMap(() => lines.flatMap(() => [0, 1, 0])), 3) }, index)
}

/** The shallows about rooms that stand in the water. The finish fades them out before this edge. */
const shallows = (y: number) => fromGeometry(new RingGeometry(0.1, 1400, 40, 8).rotateX(-Math.PI / 2).translate(0, y + 0.06, 0), ['position', 'normal'])

/** A place from its pack alone: its ground, water, trees and streets, houses in warm stone, and its own building or one we made up. */
export function buildPlain(id: string, site: Site, told: Told, stand: Standing, detail: PlaceDetail, made?: Made): Model {
  const to = new Collector()
  const { ground, own, others, turn } = stand
  const survey = readSurvey(site)
  const has = (what: 'ground' | 'sea') => made?.has?.includes(what) ?? false
  if (!has('ground')) to.add(layGround(detail.ground === 1 ? survey : coarser(survey, FINE_GROUND, detail.ground)), { name: 'ground', frame: 'map', finish: 'earth', receives: true, ...(made?.behind?.includes('ground') && { unmirrored: true, loose: true }) })
  if (site.sea !== undefined && !has('sea')) to.add(sea(site.sea), { name: 'sea', frame: 'map', finish: 'water', receives: true })
  if (site.sea !== undefined && told.ours === 'pavilions') to.add(shallows(site.sea), { name: 'lagoon', frame: 'map', finish: 'lagoon' })
  const random = chance(seedOf(id))
  const k = new Kit(random)
  k.fine = detail.mouldings
  let lamps: Lamp[] = []
  if (made) buildMade(to, made, ground, random, detail)
  else if (told.ours) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const inOwn: Ground = (u, v) => ground(u * c + v * s, v * c - u * s)
    lamps = buildOurs(told.ours, k, AFLOAT.includes(told.ours) ? () => 0 : inOwn, site.sea ?? 0, random)
    fromKit(to, k.raise(), 'building')
    lampLight(to, AFLOAT.includes(told.ours) || told.ours === 'pavilions' ? () => site.sea ?? 0 : inOwn, lamps)
  }
  if (told.home) return to.model // where somebody lives nothing is drawn but the lie of the land

  for (const each of site.water) if (level(each, ground)) to.add(layWater(each), { name: 'water', frame: 'map', finish: 'water', receives: true })
  if (own) {
    k.group = 'own'
    lamps = ownBuilding(k, stand, told)
    fromKit(to, k.raise(), 'map')
  }
  const kept = detail.garden === 'whole' ? others : others.filter(({ middle, area }) => area > SMALL.area || Math.hypot(...middle) < SMALL.beyond)
  // a few are said to stand higher than the land does: their walls go down to it all the same
  const grounded = kept.map((each) => ({ ...each, low: Math.min(each.low, ...each.outline.map(([x, z]) => ground(x, z))) }))
  const townGoes = to.model.parts.length // its houses are reckoned last, and drawn before what stands between them
  const street = told.town?.lamps ? streetLamps(site, stand, detail.garden === 'whole' ? 110 : 60) : []
  if (street.length) {
    const posts = new Kit(random)
    posts.group = 'lamp posts'
    for (const { u, v, y } of street) posts.lathe('iron', u, v, [[0.14, y - 4.9], [0.06, y - 4], [0.05, y - 0.4], [0.16, y - 0.25]], '#2a2a2a', 6)
    fromKit(to, posts.raise(), 'map')
  }
  if (detail.garden === 'whole') {
    const cars = [...(street.length ? kerbCars(site.lines, ground, chance(41), CARS_WITHIN) : []), ...parkCars(site, ground, chance(31)).filter(({ at: [x, , z] }) => Math.hypot(x, z) < CARS_WITHIN * 1.6)].slice(0, MOST_CARS)
    to.crowd(to.shape('plain car', plainCar), cars, { name: 'parked cars', frame: 'map', finish: 'paint', casts: true, receives: true, spare: 'detail' })
  }
  const rows = new Kit(random)
  rows.group = 'hedges'
  for (const line of site.hedges) if (Math.hypot(line[0], line[1]) < HEDGES_WITHIN) alongLine(rows, 'hedge', line, ground)
  fromKit(to, rows.raise(), 'map')
  if (own || street.length) lampLight(to, ground, [...(own ? lamps : []), ...street], 'map')
  const { eye, way } = stand
  const { groves, model: town } = fitted({ houses: told.town ? grounded : [], groves: growing(site, told, stand, detail, made !== undefined) }, detail.triangles - trianglesOf(to.model), detail, { eye: eye.toArray(), way }, (houses) => {
    const alone = new Collector()
    return { each: told.town ? buildTown(alone, houses, told.town) : [], model: alone.model }
  })
  Object.assign(to.model.shapes, town.shapes)
  to.model.parts.splice(townGoes, 0, ...town.parts)
  const woods = () => { for (const { kind, ring, stands, sketched } of groves) putTrees(to, kind, ring, stands, sketched ? { ...detail, crowns: { ...detail.crowns, far: 'sketch' } } : detail) }
  if (made?.behind?.includes('trees')) to.unmirrored(woods)
  else woods()
  return to.model
}

/** A river that falls on its way is painted instead, as one sheet would hang in the air at its lower end. */
function level({ y, rings: [shore] }: Site['water'][number], ground: Ground) {
  let above = 0
  for (let i = 0; i < shore.length; i += 2) if (Math.abs(ground(shore[i], shore[i + 1]) - y) > 2.5) above += 1
  return above < shore.length / 2 * 0.3
}
