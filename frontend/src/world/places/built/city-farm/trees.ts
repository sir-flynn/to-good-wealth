import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three'
import { leaves, type Finesse, type Lobe } from '../../kit/plants/crowns'
import { BARK, LOOSE, MANY, SPRAY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'

// The trees of this farm. Those of the kit are one round crown each; these are boughs with sky between them, and each sort has a shape of its own.

/** A plane of London's streets, broad and mottled; an ash, high and airy; and a cherry that was planted a few years ago. */
export type Sort = 'plane' | 'ash' | 'cherry'
interface Grown { lobes: readonly Lobe[]; tall: number; /** How wide it grows for its height. */ wide: number; fork: number; foot: number; bark: string; dark: string; light: string; tip: string; sprays: number; size: number; cells: readonly number[]; loose: number; few: readonly Lobe[] }

const SORTS: Record<Sort, Grown> = {
  plane: {
    lobes: [[0.08, 2.14, 0.02, 0.44, 0.34], [-0.44, 1.86, 0.2, 0.42, 0.33], [0.5, 1.74, -0.22, 0.42, 0.32], [0.1, 1.66, 0.52, 0.4, 0.3], [-0.16, 1.74, -0.5, 0.4, 0.31], [-0.68, 1.34, -0.16, 0.36, 0.27], [0.66, 1.24, 0.28, 0.38, 0.27], [-0.3, 1.16, 0.58, 0.35, 0.25], [0.28, 1.14, -0.62, 0.35, 0.25], [0.02, 1.42, 0, 0.34, 0.3]],
    tall: 2.48, wide: 0.4, fork: 0.86, foot: 0.085, bark: '#a59a84', dark: '#34471b', light: '#8c9f4b', tip: '#a3ab58', sprays: 300, size: 0.33, cells: [LOOSE, SPRAY, LOOSE], loose: 0.85,
    few: [[0.1, 1.95, 0, 0.58, 0.5], [-0.46, 1.36, 0.24, 0.54, 0.4], [0.46, 1.3, -0.22, 0.56, 0.42]],
  },
  ash: {
    lobes: [[0.04, 3.02, 0, 0.34, 0.4], [-0.36, 2.62, 0.14, 0.34, 0.36], [0.4, 2.5, -0.12, 0.34, 0.36], [0.06, 2.3, 0.42, 0.33, 0.34], [-0.12, 2.24, -0.44, 0.33, 0.34], [-0.58, 1.94, -0.14, 0.34, 0.3], [0.6, 1.8, 0.2, 0.34, 0.3], [-0.24, 1.62, 0.56, 0.32, 0.27], [0.24, 1.58, -0.58, 0.31, 0.27]],
    tall: 3.42, wide: 0.28, fork: 1.15, foot: 0.07, bark: '#857b6c', dark: '#3f5522', light: '#8ea24c', tip: '#a9b262', sprays: 250, size: 0.34, cells: [LOOSE], loose: 1.05,
    few: [[0, 2.72, 0, 0.5, 0.66], [-0.38, 1.9, 0.18, 0.5, 0.46], [0.4, 1.84, -0.18, 0.5, 0.46]],
  },
  cherry: {
    lobes: [[0.06, 1.66, 0.04, 0.38, 0.3], [-0.5, 1.34, 0.14, 0.38, 0.27], [0.52, 1.3, 0.1, 0.37, 0.27], [0.02, 1.26, -0.52, 0.36, 0.26], [-0.06, 1.22, 0.56, 0.35, 0.25]],
    tall: 1.96, wide: 0.36, fork: 0.72, foot: 0.05, bark: '#6d4a3c', dark: '#3d4a1e', light: '#7f9440', tip: '#98a04c', sprays: 170, size: 0.3, cells: [SPRAY, LOOSE], loose: 0.9,
    few: [[-0.3, 1.34, 0.1, 0.55, 0.42], [0.34, 1.4, -0.08, 0.55, 0.42]],
  },
}
const PLAIN_BEYOND = 300
const UP = new Vector3(0, 1, 0)

function grow(sort: Sort, finesse: Finesse) {
  const { lobes, few, tall, fork, foot, bark, dark, light, tip, sprays, size, cells, loose } = SORTS[sort]
  const plant = new Plant()
  const random = chance(sort.length * 71 + tall * 10)
  const near = finesse === 2
  const some = near || finesse === 1 ? lobes : few
  if (near) leaves(plant, random, lobes, sprays, size, cells, dark, light, tall, { inner: 0.6, core: 0, loose, tip, rough: 0.35 })
  else leaves(plant, random, some, finesse === 1 ? lobes.length * 9 : 13, finesse === 1 ? 0.5 : 0.95, [MANY], dark, light, tall, { inner: finesse === 1 ? 0.66 : 0.74, core: finesse === 1 ? 0 : 'block', loose: 0.7, few: true })
  const stem = (from: Vector3, to: Vector3, low: number, top: number, sides: number) => {
    const way = to.clone().sub(from)
    const bough = new CylinderGeometry(top, low, way.length(), sides, 1, true).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize())).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
    const mottled = new Color(bark)
    plant.solid(bough, BARK, (at) => mottled.clone().multiplyScalar(0.82 + 0.3 * Math.abs(Math.sin(at.y * 9 + at.x * 5))), undefined, 0.5)
  }
  const top = new Vector3(0.02, fork, 0.01)
  stem(new Vector3(0, -0.02, 0), top, foot, foot * 0.72, near ? 8 : 4)
  // a bough to every mass of leaves, seen in the gaps between them
  if (near || finesse === 1) for (const [i, [x, y, z]] of lobes.entries()) if (near || i % 2) {
    const knee = new Vector3(x * 0.42, fork + (y - fork) * 0.5, z * 0.42)
    stem(top, knee, foot * 0.46, foot * 0.3, near ? 5 : 3)
    if (near) stem(knee, new Vector3(x * 0.92, y, z * 0.92), foot * 0.3, foot * 0.12, 4)
  }
  return plant.build(tall)
}

export interface Planted { u: number; v: number; high: number; wide?: number; tint: Color; turn: number }
/** Sets a grove down as finely as the level allows: 3 and 2 close by, 1 further off. */
export function grove({ to, at, detail }: Work, sort: Sort, ring: 3 | 2 | 1, trees: readonly Planted[]) {
  const finesse = ring === 3 ? 2 : detail.crowns[ring === 2 ? 'close' : 'near']
  const shape = (fine: Finesse) => to.shape(`${sort} ${fine}`, () => grow(sort, fine))
  const stands = trees.map(({ u, v, high, wide = high * SORTS[sort].wide, tint, turn }): Stand => ({ at: [u, at(u, v) - 0.05, v], turn, size: [wide, high, wide], colour: tint }))
  to.crowd(shape(finesse), stands, { name: `own ${sort} ${ring}`, frame: 'building', finish: 'leaves', casts: true, receives: true, ...(finesse !== detail.plain && { afar: { shape: shape(detail.plain), beyond: PLAIN_BEYOND } }) })
}
