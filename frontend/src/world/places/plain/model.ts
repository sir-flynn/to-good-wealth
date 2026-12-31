import { RingGeometry } from 'three'
import type { Site } from '../../maps/site'
import type { PlaceDetail } from '../detail'
import type { Raised, Spot } from '../kit/building/Faces'
import { Kit } from '../kit/building/Kit'
import { type Lamp, lampLight } from '../kit/lamps'
import { layGround } from '../kit/land/ground'
import { coarser, type Ground, readSurvey, wholeNumbers } from '../kit/land/survey'
import { type Found, plantTrees, type Wood } from '../kit/land/trees'
import { layWater } from '../kit/land/water'
import { Collector, type Frame, type Model } from '../kit/parts'
import { crown, type Finesse, type Tree } from '../kit/plants/crowns'
import { chance } from '../kit/random'
import { fromGeometry, shapeOf, values } from '../kit/shape'
import { buildOurs } from './ours'
import { ownBuilding } from './own'
import { buildTown } from './town'
import { AFLOAT, type Told } from './told'
import type { Standing } from './view'

const SEE_THROUGH = ['glassroof', 'window', 'pool']
/** From farther than this a tree is a few dots, and the plainest crown is enough. */
const PLAIN_BEYOND = { close: 650, near: 300 }
/** Metres from the middle within which the ground is always drawn as finely as it was surveyed. */
const FINE_GROUND = 220
const SEA_REACH = 24_000
/** Far off, houses are few dots high. The smallest screens leave out the smallest of them there. */
const SMALL = { beyond: 700, area: 140 }
const [LAMP_EVERY, LAMPS_WITHIN] = [26, 230]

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

function plant(to: Collector, site: Site, told: Told, stand: Standing, detail: PlaceDetail) {
  const { ground, eye, way, width, own } = stand
  const across: Spot = [way[1], -way[0]]
  const wood: Wood = {
    random: chance(11), middle: [0, 0], share: detail.trees, firs: told.firs ?? 0.12, close: () => false, bank: () => null,
    bare({ x, z, r }: Found) {
      const along = x * way[0] + z * way[1]
      const aside = Math.abs(x * across[0] + z * across[1])
      if (Math.hypot(x, z) < (own ? 0 : width * 0.42) + r) return true
      // nothing stands between whoever arrives and what they came to see
      return along > 0 && along < Math.hypot(eye.x, eye.z) + 10 && aside < r + 3 + along * 0.45
    },
  }
  const shape = (kind: Tree, finesse: Finesse) => to.shape(`${kind} ${finesse}`, () => crown(kind, finesse))
  for (const { kind, ring, stands } of plantTrees(wholeNumbers(site.trees), ground, wood)) {
    if (kind === 'laurel') continue
    const at = ring === 2 ? 'close' : ring === 1 ? 'near' : 'far'
    const finesse = detail.crowns[at]
    to.crowd(shape(kind, finesse), stands, {
      name: `trees ${kind}${ring}`, frame: 'map', finish: 'leaves', casts: at !== 'far', receives: true, wood: at !== 'close', ...(at === 'far' && { spare: 'wood' }),
      ...(at !== 'far' && finesse !== detail.plain && { afar: { shape: shape(kind, detail.plain), beyond: PLAIN_BEYOND[at] } }),
    })
  }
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
export function buildPlain(id: string, site: Site, told: Told, stand: Standing, detail: PlaceDetail): Model {
  const to = new Collector()
  const { ground, own, others, turn } = stand
  const survey = readSurvey(site)
  to.add(layGround(detail.ground === 1 ? survey : coarser(survey, FINE_GROUND, detail.ground)), { name: 'ground', frame: 'map', finish: 'earth', receives: true })
  if (site.sea !== undefined) to.add(sea(site.sea), { name: 'sea', frame: 'map', finish: 'water', receives: true })
  if (site.sea !== undefined && told.ours === 'pavilions') to.add(shallows(site.sea), { name: 'lagoon', frame: 'map', finish: 'lagoon' })
  const random = chance(seedOf(id))
  const k = new Kit(random)
  k.fine = detail.mouldings
  let lamps: Lamp[] = []
  if (told.ours) {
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
  if (told.town) buildTown(to, kept, told.town)
  const street = told.town?.lamps ? streetLamps(site, stand, detail.garden === 'whole' ? 110 : 60) : []
  if (street.length) {
    const posts = new Kit(random)
    posts.group = 'lamp posts'
    for (const { u, v, y } of street) posts.lathe('iron', u, v, [[0.14, y - 4.9], [0.06, y - 4], [0.05, y - 0.4], [0.16, y - 0.25]], '#2a2a2a', 6)
    fromKit(to, posts.raise(), 'map')
  }
  if (own || street.length) lampLight(to, ground, [...(own ? lamps : []), ...street], 'map')
  plant(to, site, told, stand, detail)
  return to.model
}

/** A river that falls on its way is painted instead, as one sheet would hang in the air at its lower end. */
function level({ y, rings: [shore] }: Site['water'][number], ground: Ground) {
  let above = 0
  for (let i = 0; i < shore.length; i += 2) if (Math.abs(ground(shore[i], shore[i + 1]) - y) > 2.5) above += 1
  return above < shore.length / 2 * 0.3
}
