import { Color, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { Clay, mixed } from './Clay'
import { drift, grown, lush } from './ground'
import { DOOR, KOPJE, LOOSE } from './measures'

/** A tussock a metre high: blades that bow out of one foot, green and dark below and straw above, and here and there a seed head. */
function tussock(blades: number, steps: 1 | 2, wide: number, heads: number): Shape {
  const clay = new Clay()
  const random = chance(blades)
  for (let i = 0; i < blades; i++) {
    const a = i * 2.39996 + random()
    const [out, high, bow] = [0.05 + random() * 0.17, 0.5 + random() * 0.5, 0.1 + random() * 0.34]
    const [dx, dz] = [Math.sin(a), Math.cos(a)]
    const turn = random() * 3.14
    const [sx, sz] = [Math.sin(turn) * wide, Math.cos(turn) * wide]
    const at = (t: number) => new Vector3(dx * (out + bow * t * t), high * t * (1 - 0.14 * t * t), dz * (out + bow * t * t))
    const light = new Vector3(dx * 0.35, 1, dz * 0.35).normalize()
    const colour = (t: number) => mixed('#57592f', '#fff3cf', t ** 0.8).multiplyScalar(0.85 + random() * 0.1)
    const points: Parameters<Clay['put']>[1][number][] = []
    for (let n = 0; n < steps; n++) for (const side of [-1, 1]) {
      const t = n / steps
      const thick = side * (1 - t * 0.35)
      points.push({ at: at(t).add(new Vector3(sx * thick, n ? 0 : -0.08, sz * thick)), light, colour: colour(t), s: 0, t })
    }
    points.push({ at: at(1), light, colour: colour(1), s: 0, t: 1 })
    clay.put(LOOSE.grass, points, steps === 2 ? [0, 1, 3, 0, 3, 2, 2, 3, 4] : [0, 1, 2])
    if (i >= heads) continue
    const [top, fat] = [at(1), 0.006 + wide * 0.5]
    const pale = mixed('#d9c08a', '#fff0c8', random())
    clay.put(LOOSE.grass, [[0, -0.06], [fat, 0.02], [0, 0.2], [-fat, 0.02]].map(([p, q]) => ({ at: top.clone().add(new Vector3(p * Math.sin(turn) + dx * q * 0.6, q, p * Math.cos(turn) + dz * q * 0.6)), light, colour: pale, s: 0, t: 1 })), [0, 1, 2, 0, 2, 3])
  }
  return clay.shapes().get(LOOSE.grass)!
}

const GREEN = new Color('#8a8c4a')
const TINTS = ['#d6b877', '#c8ab6b', '#cbb47c', '#b9a566', '#a9a05f', '#dcc48c']
/** The long grass, thick before whoever arrives and thinner and coarser with every metre. */
export function grass({ to, at, whole, detail }: Work) {
  const random = chance(1913)
  const CAMP: Spot = [-8, 2]
  const ring = (name: string, shape: string, middle: Spot, near: number, far: number, many: number, size: number, inside: (u: number, v: number) => boolean = () => false, thins = name === 'beyond') => {
    const stands: Stand[] = []
    for (let i = 0; i < many; i++) {
      const [r, a] = [Math.sqrt(near * near + (far * far - near * near) * (i + random()) / many), i * 2.39996 + random() * 0.6]
      const [u, v] = [middle[0] + Math.sin(a) * r, middle[1] + Math.cos(a) * r]
      if (inside(u, v)) continue
      if (thins && random() < smooth(far * 0.72, far * 1.04, r)) continue
      const high = grown(u, v)
      if (!high || (drift(u / 2.3, v / 2.3 + 40) < 0.26 && random() < 0.8)) continue // bare soil between
      if (Math.hypot(u - DOOR[0], v - DOOR[1]) < 1.5) continue
      const wild = smooth(18, 34, Math.hypot(u, v))
      if (wild && random() > 1 - wild * (0.55 - 0.9 * lush(u, v))) continue // it stands in swards, and thinly between them
      const tall = (0.5 + random() * 0.38) * high * size ** 0.3
      const wide = 0.35 + 0.65 * Math.min(1, high) // what is trodden short is small as well
      const colour = new Color(TINTS[Math.floor(random() * TINTS.length)]).multiplyScalar(0.82 + random() * 0.3)
      colour.lerp(GREEN, drift(u / 9, v / 9 + 7) > 0.56 ? 0.5 : 0.8 * lush(u, v) * smooth(16, 30, Math.hypot(u, v)))
      stands.push({ at: [u, at(u, v) - 0.03, v], turn: random() * 6.3, size: [size * wide * (0.85 + random() * 0.5), tall, size * wide * (0.85 + random() * 0.5)], colour })
    }
    to.crowd(shape, stands, { name: `grass ${name}`, frame: 'building', finish: LOOSE.grass, receives: true })
  }
  const nearby = (reach: number) => (u: number, v: number) => Math.hypot(u - DOOR[0], v - DOOR[1]) < reach
  const [fine, middle, coarse] = [() => tussock(13, 2, 0.009, 4), () => tussock(11, 1, 0.013, 3), () => tussock(7, 1, 0.023, 0)]
  if (!whole) {
    const phone = Boolean(detail.shadows)
    const reach = phone ? 9 : 7
    // held upright, a phone stands further back
    ring('before the door', to.shape('tussock', fine), phone ? [3.5, 7] : DOOR, phone ? 0 : 1.5, phone ? 10 : reach, phone ? 300 : 90, 1.4)
    ring('of the camp', to.shape('middling tussock', middle), CAMP, 0, phone ? 34 : 27, phone ? 1300 : 420, phone ? 1.8 : 2, nearby(reach))
    if (!phone) ring('between', to.shape('plain tussock', () => tussock(7, 1, 0.019, 0)), CAMP, 0, 31, 1000, 1.9, nearby(5))
    if (phone) ring('by the rocks', to.shape('middling tussock', middle), KOPJE, 8, 26, 480, 1.6)
    else ring('by the rocks', to.shape('plain tussock', () => tussock(7, 1, 0.019, 0)), KOPJE, 9, 21, 100, 1.9)
    if (phone) ring('beyond', to.shape('coarse tussock', coarse), CAMP, 34, 60, 1300, 2.6)
    return
  }
  const [more, reach] = [detail.corners ? 1.6 : 1, detail.mirror ? 140 : detail.corners ? 105 : 84]
  ring('before the door', to.shape('tussock', fine), DOOR, 1.5, 15, 900 * more, 1.1)
  ring('of the camp', to.shape('middling tussock', middle), CAMP, 0, 42, 3500 * more, 1.45, nearby(15))
  const rocks = (u: number, v: number) => Math.hypot(u - KOPJE[0], v - KOPJE[1]) < 40
  ring('beyond', to.shape('coarse tussock', coarse), CAMP, 42, reach, (detail.corners ? 17000 : 6000), 2.3, rocks, true)
  ring('by the rocks', to.shape('middling tussock', middle), KOPJE, 8, 40, (detail.corners ? 5200 : 2000), 1.35, (u, v) => Math.hypot(u - CAMP[0], v - CAMP[1]) < 42)
}
