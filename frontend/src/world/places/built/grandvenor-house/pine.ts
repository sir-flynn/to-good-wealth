import { BufferGeometry, Color, CylinderGeometry, Quaternion, Vector3 } from 'three'
import { chance, type Random } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { type Finesse, leaves, type Lobe } from '../../kit/plants/crowns'
import { BARK, LOOSE, MANY, SPRAY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { tinted } from '../../kit/land/planting'
import type { Ring } from '../../kit/land/trees'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { GATE } from './measures'

// The Scots pine, which the kit has not: a tall stem, bare for two thirds, grey and cracked at its foot and as orange as a fox above, under a
// few flat clouds of blue-green needles. A unit high and a unit in reach, as the kit's trees are.

/** How high it stands for its reach, and how many forms of it there are. */
const TALL = 5.4
const FORMS = 3
const [FOOT, FOX, STUB] = ['#8a7767', '#cd8f62', '#83705f'].map((each) => new Color(each))
const [DARK, LIGHT] = ['#2f4636', '#93ad8c']
const UP = new Vector3(0, 1, 0)
const TONE = new Color()

/** Where the middle of the stem is at a share of its height: it bends once, and leans a little. */
const stemAt = (form: number, t: number) => new Vector3(Math.sin(t * 2.6) * [0.2, -0.13, 0.08][form] + t * t * [0.16, 0.1, -0.2][form], t * TALL, Math.sin(t * 3.4) * [0.06, 0.12, -0.1][form])
const thick = (t: number) => 0.066 * (1 - t * 0.72) + 0.026 * Math.max(0, 1 - t * 16)
const bark = ({ y }: Vector3) => {
  const t = Math.min(1, Math.max(0, (y / TALL - 0.26) / 0.24))
  return TONE.copy(FOOT).lerp(FOX, t * t * (3 - 2 * t))
}

function stem(plant: Plant, form: number, sides: number, pieces: number) {
  const bole = new CylinderGeometry(1, 1, 0.94, sides, pieces, true).translate(0, 0.47, 0)
  const { position } = bole.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i)
    const [at, r] = [stemAt(form, t), thick(t)]
    position.setXYZ(i, at.x + position.getX(i) * r, at.y, at.z + position.getZ(i) * r)
  }
  bole.computeVertexNormals()
  plant.solid(bole, BARK, bark, undefined, 0.5)
}

function branch(plant: Plant, from: Vector3, to: Vector3, a: number, b: number, sides: number, tone: (at: Vector3) => Color) {
  const way = to.clone().sub(from)
  const long = way.length()
  const shape: BufferGeometry = new CylinderGeometry(b, a, long, sides, 1, true).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate(from.x, from.y, from.z)
  plant.solid(shape, BARK, tone, undefined, 0.5)
}

/** The clouds of needles, each at the end of a bough: where the bough leaves the stem, and the cloud itself. */
function clouds(form: number, random: Random, many: number): { from: Vector3; lobe: Lobe }[] {
  return Array.from({ length: many }, (_, i) => {
    const t = (i + 0.35) / many
    const high = 0.56 + t * 0.38
    const [turn, out] = [i * 2.4 + form * 1.3, (0.78 - t * 0.66) * (0.8 + random() * 0.36)]
    const from = stemAt(form, high - 0.03)
    const across = (0.44 - t * 0.08) * (0.8 + random() * 0.4)
    return { from, lobe: [from.x + Math.sin(turn) * out, high * TALL + 0.16 + random() * 0.12, from.z + Math.cos(turn) * out, across, across * (0.27 + random() * 0.09)] }
  })
}

function pine(finesse: Finesse, form: number): Shape {
  const plant = new Plant()
  const random = chance(61 + form * 7)
  const n = ({ sketch: 0, 0: 1, 1: 2, 2: 3 } as const)[finesse]
  const all = clouds(form, random, [3, 4, 8, 13][n])
  const lobes = all.map(({ lobe: [x, y, z, across, up] }): Lobe => (n < 2 ? [x * 0.7, y, z * 0.7, across * 1.55, up * 1.5] : [x, y, z, across, up]))
  leaves(plant, random, lobes, [9, 18, 100, 560][n], [0.95, 0.8, 0.42, 0.27][n], n === 3 ? [LOOSE, SPRAY, LOOSE] : [MANY], n < 2 ? '#48604f' : DARK, LIGHT, TALL * 0.5, { inner: n === 3 ? 0.66 : n === 2 ? 0.8 : 0.5, core: n < 2 ? 'block' : n === 2 ? 0 : 1, loose: n === 3 ? 0.95 : 0.6, few: n < 3, rough: n === 3 ? 0.3 : 0 })
  stem(plant, form, [3, 4, 6, 9][n], [1, 2, 4, 9][n])
  if (n > 1) {
    for (const { from, lobe: [x, y, z] } of all) branch(plant, from, new Vector3(x, y - 0.06, z), 0.032, 0.014, n === 3 ? 5 : 3, bark)
    for (let i = 0; i < (n === 3 ? 7 : 3); i++) { // what is left of boughs that died in the shade
      const [t, turn] = [0.33 + i * 0.037, i * 2.1 + form]
      const from = stemAt(form, t)
      const long = 0.06 + random() * 0.09
      branch(plant, from, new Vector3(from.x + Math.sin(turn) * long, from.y + 0.02 + random() * 0.05, from.z + Math.cos(turn) * long), 0.013, 0.005, 3, () => STUB)
    }
  }
  return plant.build(TALL)
}

export interface PineSpot { at: readonly [u: number, v: number]; high: number; form?: number; turn?: number }
/** From farther than this the plainest form is enough, as with the kit's trees. */
const PLAIN_BEYOND = { close: 650, near: 300 }

/** Plants pines as `work.plant` does other trees: 3 for those nearest to whoever arrives, and then 2, 1 and 0. They give way to the lens as every tree does. */
export function pines({ to, at, detail, random }: Work, spots: readonly PineSpot[], ring: Ring | 3) {
  const where = ring > 1 ? 'close' : ring === 1 ? 'near' : 'far'
  const finesse = ring > 2 ? 2 : detail.crowns[where]
  const shape = (fine: Finesse, form: number) => to.shape(`scots pine ${fine} ${form}`, () => pine(fine, form))
  const forms = [1, 2, FORMS, FORMS][ring] // far off nobody tells one from another
  for (let form = 0; form < forms; form++) {
    const stands = spots.flatMap(({ at: [u, v], high, form: own, turn = random() * 6.3 }, i): Stand[] => ((own ?? i % forms) === form ? [{ at: [u, at(u, v) - 0.15, v], turn, size: [high / TALL, high, high / TALL], colour: tinted(random) }] : []))
    const far = ({ at: [u, , v] }: Stand) => Math.hypot(u - GATE.u, v - GATE.v)
    stands.sort((a, b) => far(a) - far(b)) // the nearest to whoever arrives first, as what it hides is then not worked out
    to.crowd(shape(finesse, form), stands, {
      name: `own trees pine${ring} ${form}`, frame: 'building', finish: 'leaves', casts: where !== 'far', receives: true, wood: where !== 'close', ...(where === 'far' && { spare: 'wood' }),
      ...(where !== 'far' && finesse !== detail.plain && { afar: { shape: shape(detail.plain, form), beyond: PLAIN_BEYOND[where] } }),
    })
  }
}
