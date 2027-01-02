import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three'
import { leaves, type Lobe } from '../../kit/plants/crowns'
import { BARK, LOOSE, MANY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'

// A tall gum tree: pale bare limbs that part low down and lean apart, and at their ends loose heads of grey leaves with sky between them.

const TALL = 4.5
const UP = new Vector3(0, 1, 0)
/** The limbs, each through three spots and as thick as it says at its foot. They come out of the stem one above another. */
const LIMBS = [
  { thick: 0.085, way: [[0, 0, 0], [0.05, 1.3, 0.02], [0.02, 2.4, -0.04]] }, { thick: 0.05, way: [[0.02, 2.3, -0.04], [-0.06, 3.1, 0.02], [0.04, 3.9, 0.04]] },
  { thick: 0.05, way: [[0.05, 1.3, 0.02], [0.3, 1.95, 0.12], [0.56, 2.7, 0.2]] }, { thick: 0.045, way: [[0.04, 1.75, 0], [-0.3, 2.3, 0.14], [-0.55, 3, 0.26]] },
  { thick: 0.04, way: [[0.03, 2, -0.02], [-0.06, 2.5, -0.34], [-0.1, 3.1, -0.58]] }, { thick: 0.035, way: [[0.02, 2.5, -0.03], [0.26, 3, -0.2], [0.4, 3.5, -0.32]] },
] as const
/** The heads of leaves, flat and apart. */
const HEADS: readonly Lobe[] = [
  [0.05, 4.1, 0.04, 0.34, 0.3], [-0.16, 3.62, 0.18, 0.3, 0.2], [0.6, 2.95, 0.22, 0.36, 0.26], [0.36, 2.5, 0.34, 0.24, 0.16], [-0.58, 3.24, 0.28, 0.36, 0.26], [-0.5, 2.62, -0.04, 0.26, 0.17],
  [-0.12, 3.3, -0.6, 0.35, 0.25], [0.44, 3.72, -0.34, 0.33, 0.25], [0.16, 2.95, -0.42, 0.22, 0.15], [0.3, 3.3, 0.2, 0.24, 0.16],
]

/** One of them, a unit high and a unit in reach; `fine` has small leaves, and the other fewer and larger ones. */
export function gum(fine: boolean) {
  const plant = new Plant()
  const random = chance(fine ? 421 : 422)
  const [pale, dusky] = [new Color('#d9cfbd'), new Color('#9a8a74')]
  const tone = new Color()
  for (const { thick, way } of LIMBS) for (let i = 0; i < 2; i++) {
    const [a, b] = [new Vector3(...way[i]), new Vector3(...way[i + 1])]
    const long = a.distanceTo(b)
    const [foot, top] = [thick * (1 - i * 0.34), thick * (0.66 - i * 0.3)]
    const limb = new CylinderGeometry(top, foot, long * 1.03, fine ? 7 : 3, 1, true).applyQuaternion(new Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())).translate(...a.clone().add(b).multiplyScalar(0.5).toArray())
    plant.solid(limb, BARK, (p) => tone.copy(pale).lerp(dusky, Math.max(0, 0.75 - p.y * 1.1)), undefined, 0.5)
  }
  if (fine) leaves(plant, random, HEADS, 240, 0.38, [LOOSE], '#535d48', '#b6bda0', TALL, { inner: 0.44, core: 0, loose: 1, rough: 0.5 })
  else leaves(plant, random, HEADS.slice(0, 8), 42, 0.66, [MANY], '#4c5543', '#7f8a70', TALL, { inner: 0.5, core: 'block', loose: 0.9 })
  return plant.build(TALL)
}
