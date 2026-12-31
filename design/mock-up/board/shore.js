// The natural shore round a dream: it meets the model's own ground all the way round, hides the cut tray and runs down into the sea.
import { Vector3 } from 'three'
import { conifer, cypress } from '@game/models/kit/plants/sprays'
import { grassTuft, rosette } from '@game/models/kit/plants/garden'
import { tuft } from '@game/models/kit/plants/tuft'
import { blend } from '@game/models/kit/shapes/surface'
import * as Alpine from '@game/models/dreams/alpineWinter/finishes'
import * as Finca from '@game/models/dreams/fincaCortesin/finishes'
import * as Links from '@game/models/dreams/fairwayTour/finishes'
import * as Park from '@game/models/dreams/namesakePark/finishes'
import * as Downs from '@game/models/dreams/queensdownHouse/finishes'
import { ground as snowAt } from '@game/models/dreams/alpineWinter/slopes'
import { turfAt } from '@game/models/dreams/fairwayTour/links'
import { lie } from '@game/models/dreams/queensdownHouse/plan'
import { signedNoise } from '@game/models/sculpt/noise'
import { boulder } from '@game/models/sculpt/organic'
import * as P from '@game/models/sculpt/palette'
import { seeded } from '@game/models/sculpt/random'
import { Sculptor } from '@game/models/sculpt/Sculptor'

const HALF = 1.405
const TURN = Math.PI * 2
const wetRock = { ...P.darkStone, roughness: 0.35 }
// one treatment for the whole surface: between two of them the shader would pass through all the others
const PLAIN = 0

/** What the land is made of from the top down, how many rocks lie along it and what grows there. */
const KINDS = {
  'queensdown-house': { top: Downs.downland, bank: Downs.chalk, rock: Downs.chalk, rocks: 20, size: 0.09, plant: (s, at, r) => grassTuft(s, at, 0.07, 9, r), plants: 26 },
  'invisible-house': { top: P.desertSand, bank: P.granite, rock: P.granite, rocks: 34, size: 0.16, plant: (s, at) => rosette(s, at, 0.085, 11), plants: 10 },
  'alpine-winter': { top: Alpine.snow, bank: Alpine.rock, rock: Alpine.rockDark, rocks: 30, size: 0.13, plant: (s, at, r) => conifer(s, at, 0.3 + r() * 0.16, 0.1, { high: true, finish: Alpine.spruce, snow: Alpine.snow }, r), plants: 9 },
  'finca-cortesin': { top: Finca.lawn, bank: P.sandstone, rock: P.sandstone, rocks: 26, size: 0.12, plant: (s, at, r) => cypress(s, at, 0.3 + r() * 0.2, true, Finca.cypressLeaf, r), plants: 7 },
  'namesake-park': { top: Park.lawn, bank: P.bladeStone, rock: P.bladeStone, rocks: 26, size: 0.11, plant: (s, at, r) => tuft(s, at, 0.08, 7, 0.5, 0.014, Park.lime, r), plants: 24 },
  'fairway-tour': { top: Links.rough, bank: Links.sand, rock: P.granite, rocks: 14, size: 0.08, plant: (s, at, r) => grassTuft(s, at, 0.1, 11, r), plants: 38 },
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const GROUNDS = { 'queensdown-house': lie, 'alpine-winter': snowAt, 'fairway-tour': turfAt, 'finca-cortesin': () => 0.082 }

/** How high a model's own ground stands where it is cut, in the direction of a point outside it. */
export function edgeOf(id) {
  const ground = GROUNDS[id] ?? (() => 0.1)
  return (x, z) => {
    const inside = 1.415 / Math.max(Math.abs(x), Math.abs(z))
    return ground(x * inside, z * inside)
  }
}

/** Sculpts the shore in the model's own units. `gate` is where the path comes ashore, in the same units, and is kept clear. */
export function sculptShore(id, edge, gate) {
  const { top, bank, rock, rocks, size, plant, plants } = KINDS[id]
  const s = new Sculptor()
  const seed = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0)
  const random = seeded(seed)
  const around = 180
  const rows = 14

  const place = (turn, t) => {
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
    const flat = Math.max(Math.abs(dx), Math.abs(dz))
    // the sides swell and the corners are drawn in, so that the square inside is lost
    const corner = smooth(0.98, 0.72, flat)
    const wander = (signedNoise(dx * 2.3 + seed, dz * 2.3) * 0.16 + signedNoise(dx * 7 + seed, dz * 7) * 0.06) * (1 - 0.7 * corner)
    const reach = 0.74 - 0.38 * corner + wander
    const out = HALF / flat + t * reach
    const [x, z] = [dx * out, dz * out]
    const start = edge(x, z) + 0.003
    const rough = Math.sin(Math.PI * Math.min(1, t * 1.05)) * (signedNoise(x * 6 + seed, z * 6) * 0.028 + signedNoise(x * 15, z * 15 + seed) * 0.014)
    const near = Math.hypot(x - gate[0], z - gate[1])
    // land pressed level under the path
    const y = start + (-0.16 - start) * smooth(0.16 + 0.24 * corner, 1, t) + rough * smooth(0.18, 0.4, near) - 0.03 * smooth(0.3, 0.12, near) * smooth(0, 0.2, t)
    return new Vector3(x, y, z)
  }
  const ids = []
  for (let i = 0; i <= around; i++) {
    const turn = (i / around) * TURN
    ids.push([])
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const at = place(turn, t)
      const along = place(turn + 0.01, t).sub(place(turn - 0.01, t))
      const outward = place(turn, Math.min(1, t + 0.03)).sub(place(turn, Math.max(0, t - 0.03)))
      const normal = outward.cross(along).normalize()
      const patch = signedNoise(at.x * 9, at.z * 9 + seed) * 0.03
      const bare = smooth(0.085, 0.045, at.y + patch)
      const ground = { ...blend(blend(top, bank, bare), wetRock, 0.7 * smooth(0.03, 0.012, at.y)), pattern: PLAIN }
      ids[i].push(s.vertex(at, normal, ground))
    }
  }
  for (let i = 0; i < around; i++) for (let j = 0; j < rows; j++) s.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j])

  const clear = (at, room) => Math.hypot(at.x - gate[0], at.z - gate[1]) > room
  for (let i = 0; i < rocks; i++) {
    const at = place(((i + random() * 0.8) / rocks) * TURN, 0.58 + random() * 0.4)
    const big = size * (0.45 + random() ** 2 * 1.1)
    if (clear(at, 0.36 + big)) boulder(s, new Vector3(at.x, Math.max(0.0, at.y) + big * 0.16, at.z), new Vector3(big * (0.9 + random() * 0.5), big * (0.55 + random() * 0.35), big), 2, i % 4 ? rock : blend(rock, wetRock, 0.5), random)
  }
  for (let i = 0; i < plants; i++) {
    const at = place(((i + random() * 0.9) / plants) * TURN, 0.12 + random() * 0.26)
    if (clear(at, 0.42)) plant(s, at.setY(at.y - 0.005), random)
  }
  return s
}
