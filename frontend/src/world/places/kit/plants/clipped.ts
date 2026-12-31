import { Color, ConeGeometry, SphereGeometry, Vector3 } from 'three'
import { chance } from '../random'
import type { Shape } from '../shape'
import { leaves } from './crowns'
import { DENSE, FLOWER, MAPLE, SPRAY } from './leafSheet'
import { Plant } from './Plant'

// As in crowns.ts, each has the run of chance it was first drawn with.
const NEAR = 14
const LETTERS = 31
const [V, N, F, SPARE] = Array.from({ length: 4 }, () => new Vector3())
const TONE = new Color()

/** A maple clipped to a ball, turning orange at the top. Without `fine` it has fewer and larger leaves, as have the others here. */
export function mopMaple(fine = true): Shape {
  const plant = new Plant()
  if (fine) leaves(plant, chance('mop'.length * LETTERS + NEAR), [[0, 0.72, 0, 0.94, 0.68]], 250, 0.36, [MAPLE], '#3a4a1b', '#74782c', 1.42, { inner: 0.8, core: 2, loose: 0.7, tip: '#d8842a' })
  else leaves(plant, chance(1), [[0, 0.72, 0, 0.94, 0.68]], 34, 0.8, [MAPLE], '#3a4a1b', '#74782c', 1.42, { inner: 0.88, core: 1, loose: 0.7, tip: '#d8842a' })
  return plant.build(1.42)
}

/** A yew clipped to a drum with a rounded shoulder. */
export function yewDrum(fine = true): Shape {
  const plant = new Plant()
  const random = chance('yew'.length * LETTERS + NEAR)
  const wild = (reach: number) => (random() - 0.5) * reach
  const drum = new SphereGeometry(1, 22, 14)
  const { position } = drum.attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const r = Math.hypot(x, z) || 1e-6
    const w = Math.sign(y) * Math.abs(y) ** 0.8
    const k = r ** 0.62 / r * (w < 0 ? 1 : 1 - 0.1 * w)
    position.setXYZ(i, x * k, 1 + w, z * k)
  }
  drum.computeVertexNormals()
  const { normal } = drum.attributes
  const [d, l] = [new Color('#22331b'), new Color('#4a6433')]
  plant.solid(drum, DENSE, (p) => TONE.copy(d).lerp(l, 0.2 + p.y * 0.25), undefined, 0.42)
  if (fine) for (let i = 0; i < position.count; i++) for (let k = 0; k < 2; k++) {
    V.fromBufferAttribute(position, i).add(SPARE.set(wild(0.12), wild(0.12), wild(0.12)))
    if (V.y < 0.06) continue
    N.fromBufferAttribute(normal, i)
    N.y += 0.2
    N.normalize()
    F.copy(N).add(SPARE.set(wild(1.6), wild(1.6), wild(1.6)))
    TONE.copy(d).lerp(l, random())
    plant.spray(V, F, N, 0.17, 0.17, random() * 6, SPRAY, TONE)
  }
  return plant.build(2)
}

/** A golden yew clipped to a cone. */
export function goldenCone(fine = true): Shape {
  const plant = new Plant()
  const random = chance('clipped'.length * LETTERS + NEAR)
  const wild = (reach: number) => (random() - 0.5) * reach
  const [d, l] = [new Color('#5a5a1c'), new Color('#b5a344')]
  plant.solid(new ConeGeometry(0.9, 2.4, 14, 3, true).translate(0, 1.2, 0), DENSE, () => TONE.copy(d))
  for (let i = 0; i < (fine ? 120 : 24); i++) {
    const t = Math.sqrt(random())
    const a = i * 2.4
    N.set(Math.cos(a), 0.5, Math.sin(a)).normalize()
    V.set(Math.cos(a) * 0.9 * t, 2.45 * (1 - t) + 0.04, Math.sin(a) * 0.9 * t)
    F.copy(N).add(SPARE.set(wild(1.4), wild(1.4), wild(1.4)))
    TONE.copy(d).lerp(l, random())
    plant.spray(V, F, N, fine ? 0.42 : 0.8, fine ? 0.42 : 0.8, random() * 6, SPRAY, TONE)
  }
  return plant.build(2.4)
}

/** Three crossing sprays about their own foot, a unit across: a clump of flowers, or the rough top of a clipped hedge. */
export function tuft(kind: 'flower' | 'hedge'): Shape {
  const plant = new Plant()
  const up = new Vector3(0, 1, 0)
  const white = new Color('#ffffff')
  const flower = kind === 'flower'
  const cell = flower ? FLOWER : SPRAY
  const high = flower ? 0.3 : 0.05
  plant.spray(new Vector3(0, high, 0), new Vector3(0.15, 1, 0.1), up, 1, 1, 0.4, cell, white)
  for (const a of [0.3, 1.9]) plant.spray(new Vector3(0, high * 0.7, 0), new Vector3(Math.sin(a), flower ? 0.55 : 0.2, Math.cos(a)), up, 0.95, 0.8, a, cell, white)
  return plant.build(1)
}
