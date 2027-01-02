import { Matrix4, Vector3 } from 'three'
import { ball, rod } from '../../../models/kit/shapes/solids'
import { turned } from '../../../models/kit/turned/crisp'
import { type Finish, finish } from '../../../models/sculpt/finish'
import { leaf } from '../../../models/sculpt/organic'
import { type Random, seeded } from '../../../models/sculpt/random'
import type { Sculptor } from '../../../models/sculpt/Sculptor'
import { brass, WEAVE } from '../light/solid'
import { TABLE } from '../seats'

const dry = (hex: string) => finish(hex, 0.92, { pattern: WEAVE.skin })
const [STRAW, OCHRE, RUST, ROSE, CREAM, WINE, SAGE, MAUVE, MOSS] = ['#cfae78', '#c08a3e', '#a8522f', '#cf8f8a', '#efdcc0', '#6e2436', '#8a8c64', '#9c7592', '#4d5438'].map(dry)

const { top } = TABLE
type Head = (s: Sculptor, at: Vector3, out: Vector3, random: Random, fine: boolean) => void

/** A rose that was hung up to dry: petals round a closed middle. */
const rose = (of: Finish): Head => (s, at, out, random, fine) => {
  ball(s, [at.x, at.y, at.z], 0.017, fine ? 1 : 0, of)
  for (let i = 0; i < (fine ? 9 : 6); i++) {
    const a = i * 2.4 + random()
    const aside = new Vector3(Math.cos(a), 0.55 - i * 0.05, Math.sin(a)).multiplyScalar(0.03 + i * 0.0018)
    leaf(s, at.clone().addScaledVector(out, -0.012), at.clone().add(aside).addScaledVector(out, 0.008), 0.034, of)
  }
}
/** A soft plume of grass. */
const plume = (of: Finish): Head => (s, at, out, random) => {
  for (let i = 0; i < 11; i++) {
    const t = i / 11
    const root = at.clone().addScaledVector(out, t * 0.15 - 0.03)
    const a = i * 2.4
    leaf(s, root, root.clone().addScaledVector(out, 0.055).add(new Vector3(Math.cos(a), 0.15 - random() * 0.3, Math.sin(a)).multiplyScalar(0.033 * (1.25 - t))), 0.019, of)
  }
}
/** A dome of tiny heads, as of yarrow. */
const dome = (of: Finish): Head => (s, at, _, random, fine) => {
  for (let i = 0; i < (fine ? 9 : 6); i++) {
    const [a, r] = [i * 2.4, Math.sqrt(i / 9) * 0.042]
    ball(s, [at.x + Math.cos(a) * r, at.y + 0.014 - r * 0.35, at.z + Math.sin(a) * r], 0.0085 + random() * 0.003, 0, of)
  }
}
const pod = (of: Finish): Head => (s, at, _out, _random, fine) => ball(s, [at.x, at.y, at.z], [0.016, 0.021, 0.016], fine ? 1 : 0, of)
const sprig = (of: Finish): Head => (s, at, out, random) => {
  for (let i = 0; i < 7; i++) {
    const root = at.clone().addScaledVector(out, -0.11 + i * 0.024)
    const a = i * 2.9
    leaf(s, root, root.clone().add(new Vector3(Math.cos(a) * 0.045, 0.018 + random() * 0.015, Math.sin(a) * 0.045)), 0.027, of)
  }
}

const HEADS: readonly Head[] = [rose(ROSE), plume(CREAM), dome(OCHRE), sprig(SAGE), rose(CREAM), pod(WINE), plume(STRAW), rose(RUST), sprig(MAUVE), dome(WINE), rose(ROSE), plume(CREAM), pod(OCHRE), rose(WINE), sprig(SAGE)]

/** Dried flowers, low and loose, in a long shallow bowl of brass: nobody has to look round them. A few have fallen on the cloth. */
export function flowers(s: Sculptor, fine: boolean, sides: number) {
  const random = seeded(90210)
  const bowl = new Matrix4().makeRotationY(0.25).scale(new Vector3(1.7, 1, 1)).setPosition(0, top, 0)
  turned(s, [[0.1, 0], [0.11, 0.012], [0.2, 0.05], [0.235, 0.085], [0.24, 0.085], [0.2, 0.06], [0, 0.06]], sides + 8, brass, { matrix: bowl, smooth: false })
  const many = fine ? 120 : sides > 8 ? 62 : 34
  for (let i = 0; i < 26; i++) { // moss and small leaves hide the bowl
    const [a, r] = [i * 2.4, Math.sqrt(i / 26) * 0.2]
    const root = new Vector3(Math.cos(a) * r * 1.7, top + 0.055, Math.sin(a) * r)
    ball(s, root.toArray(), [0.06, 0.035 + 0.02 * (1 - r * 5), 0.05], 0, i % 3 ? MOSS : SAGE)
  }
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996
    const r = Math.sqrt((i + 0.5) / many)
    const from = new Vector3(Math.cos(a) * r * 0.24, top + 0.06, Math.sin(a) * r * 0.13)
    const over = new Vector3(Math.cos(a) * r * (0.4 + 0.24 * random()), top + 0.1 + (1 - r * r) * 0.14 + random() * 0.07, Math.sin(a) * r * (0.24 + 0.14 * random()))
    const middle = from.clone().lerp(over, 0.55).add(new Vector3(0, 0.03, 0))
    if (r > 0.6) rod(s, from.toArray(), middle.toArray(), 0.0022, SAGE, 3)
    if (r > 0.5) rod(s, middle.toArray(), over.toArray(), 0.0018, STRAW, 3)
    HEADS[i % HEADS.length](s, over, over.clone().sub(middle).normalize(), random, fine)
  }
  for (let i = 0; i < 9; i++) { // petals on the cloth
    const [a, r] = [random() * 6.28, 0.55 + random() * 0.45]
    const at = new Vector3(Math.cos(a) * r, top + 0.003, Math.sin(a) * r * 0.8)
    leaf(s, at, at.clone().add(new Vector3(random() * 0.04 - 0.02, 0.006, random() * 0.04 - 0.02)), 0.018, [ROSE, CREAM, RUST][i % 3])
  }
}
