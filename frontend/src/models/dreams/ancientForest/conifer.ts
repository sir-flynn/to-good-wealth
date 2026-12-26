import { Vector3 } from 'three'
import { leaf, limb } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { tube } from '../../kit/shapes/tube'
import { signedNoise } from '../../sculpt/noise'
import { moss, mossDeep, mossPale, needle, needlePale, spruceBark } from './finishes'

interface Conifer {
  root: Vector3
  height: number
  /** Trunk radius at head height; the foot flares to more than twice this. */
  girth: number
  /** Where the living crown begins, as a share of the height. */
  crown: number
  spread: number
  boughs: number
}

const GOLDEN = 2.399

/** Buttress roots gripping the ground around a trunk, mossed along their tops. */
function buttresses(s: Sculptor, root: Vector3, girth: number, count: number, high: boolean, random: Random): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + random() * 0.5
    const reach = girth * (2.5 + 0.9 * random())
    const at = (r: number, y: number, bend: number) => [root.x + Math.sin(a + bend) * r, root.y + y, root.z + Math.cos(a + bend) * r] as const
    tube(s, [[...at(girth * 0.45, girth * 2.6, 0), girth * 0.2, girth * 0.4], [...at(girth * 1.05, girth * 0.85, 0.05), girth * 0.24, girth * 0.36],
      [...at(reach * 0.72, girth * 0.2, 0.16), girth * 0.19, girth * 0.2], [...at(reach, -girth * 0.12, 0.3), girth * 0.09]], high ? 5 : 3, high ? 6 : 4, i % 2 ? moss : spruceBark)
  }
}

/** One drooping bough: a bare stem with flat sprays of needles to either side, longest near its foot. */
function bough(s: Sculptor, from: Vector3, yaw: number, length: number, pitch: number, pairs: number, pale: boolean): void {
  const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const across = new Vector3(out.z, 0, -out.x)
  const finish = pale ? needlePale : needle
  const spine = (t: number) => from.clone().addScaledVector(out, length * t).add(new Vector3(0, length * (pitch * t - 0.5 * t * t + 0.12 * t ** 4), 0))
  limb(s, from, spine(0.55), length * 0.028, length * 0.014, 4, spruceBark)
  for (let k = 0; k < pairs; k++) {
    const t = 0.16 + (0.78 * k) / (pairs - 1)
    const root = spine(t)
    const reach = length * 0.42 * (1.12 - t * 0.85)
    for (const side of [-1, 1]) {
      const tip = root.clone().addScaledVector(across, side * reach).addScaledVector(out, reach * 0.6)
      tip.y -= reach * 0.5
      leaf(s, root, tip, (length / pairs) * 1.3, finish)
    }
  }
  leaf(s, spine(0.72), spine(1.08), length * 0.2, finish)
}

/** A Sitka spruce or hemlock some centuries old: a buttressed column, bare and mossy below, a narrow drooping crown above. */
export function conifer(s: Sculptor, { root, height, girth, crown, spread, boughs }: Conifer, high: boolean, random: Random): void {
  const lean = (random() - 0.5) * 0.04 * height
  const axis = (t: number) => new Vector3(root.x + lean * t * t, root.y + height * t, root.z + lean * 0.5 * t * t)
  const girthAt = (t: number) => girth * (1 - t * 0.93)
  const rings = [-0.01, 0.035, 0.09, 0.25, 0.5, 0.78, 0.985]
  const flare = [2.05, 1.5, 1.12, 1, 1, 1, 1]
  const trunk = tube(s, rings.map((t, i) => [...axis(t).toArray(), girthAt(t) * flare[i]]), high ? 14 : 7, high ? 11 : 6, spruceBark, 0)
  buttresses(s, root, girth, high ? 7 : 4, high, random)

  // sleeves of moss up the damp side of the trunk
  const cushions = high ? 25 : 7
  for (let i = 0; i < cushions; i++) {
    const [t, a] = [0.05 + random() * crown * 0.95, 0.02 + random() * 0.6]
    const size = high ? 0.035 : 0.06
    const skin = (dt: number, da: number, lift: number) => trunk.at(t + dt, a + da, lift)
    const normal = skin(0, 0, 0.02).sub(skin(0, 0, 0)).normalize()
    const finish = signedNoise(i * 0.7, 2) > 0 ? moss : mossDeep
    const centre = s.vertex(skin(0, 0, girth * 0.09), normal, finish)
    const rim = Array.from({ length: 6 }, (_, k) => {
      const b = (k / 6) * Math.PI * 2
      const r = 0.7 + 0.6 * random()
      return s.vertex(skin(Math.sin(b) * size * 1.5 * r, Math.cos(b) * size * 2.2 * r, 0.0015), normal, finish)
    })
    rim.forEach((id, k) => s.triangle(centre, id, rim[(k + 1) % 6]))
  }
  // a few dead stubs below the crown
  for (let i = 0; i < 5; i++) {
    const t = crown * (0.45 + 0.1 * i)
    const a = i * GOLDEN + 1
    const from = axis(t)
    limb(s, from, from.clone().add(new Vector3(Math.sin(a), 0.1, Math.cos(a)).multiplyScalar(girth * 2.2)), girth * 0.12, girth * 0.03, 4, i % 2 ? mossDeep : spruceBark)
  }

  for (let i = 0; i < boughs; i++) {
    const share = i / (boughs - 1)
    const t = crown + (0.975 - crown) * share
    const length = spread * (1 - share) ** 0.75 * (0.82 + 0.3 * random()) * (share < 0.12 ? 0.8 : 1) + spread * 0.1
    bough(s, axis(t), i * GOLDEN + random() * 0.4, length, 0.12 + 0.35 * share, high ? 6 : 4, i % 3 === 0)
  }
  // beards of moss on the lowest boughs
  for (let i = 0; i < (high ? 16 : 6); i++) {
    const a = i * GOLDEN + 0.4
    const from = axis(crown + 0.05 * random()).add(new Vector3(Math.sin(a), 0.05, Math.cos(a)).multiplyScalar(spread * (0.3 + 0.45 * random())))
    leaf(s, from, from.clone().add(new Vector3(0, -spread * (0.22 + 0.25 * random()), 0)), spread * 0.075, i % 2 ? moss : mossPale)
  }
  leaf(s, axis(0.94), axis(1.05), girth * 0.5, needlePale)
}
