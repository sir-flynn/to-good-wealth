import type { Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { facing, mix, standing } from './draw'
import { jet } from './jet'
import { from, NEXT, WATCHER, WHITE } from './measures'

/** The newer hangar across the field: a smooth grey roof that tapers off behind, over a long front of milky glass. */
function across({ k, whole }: Work) {
  const pen = standing(k, from(131, 445), 0, facing(331))
  const [half, deep] = [151, 51]
  k.group = 'own new hangar'
  const n = whole ? 40 : 16
  const end = (x: number) => Math.max(0, 1 - Math.max(0, Math.abs(x) - half + 46) / 46) ** 0.5
  const roof = (x: number, back: number) => mix(5, 20, end(x)) * (1 - 0.5 * back ** 2.2) + 0.2
  const at = (x: number, back: number, y = roof(x, back)) => [x, y, deep / 2 - back * deep] as const
  const x = (a: number) => mix(-half, half, a)
  pen.sheet('skin', n, whole ? 8 : 4, (a, b) => at(x(a) * 1.006, mix(-0.07, 1.03, b)), '#7d8388', { flip: false, metres: (a, b) => [a * 302, b * deep] })
  pen.sheet('steel', n, 1, (a, b) => {
    const [px, , z] = at(x(a) * 1.006, -0.07)
    return [px, roof(x(a), -0.07) - 1.1 * (1 - b), z]
  }, '#6a7075')
  pen.sheet('skin', n, 1, (a, b) => {
    const [px, y, z] = at(x(a) * 1.006, mix(-0.07, 0, b))
    return [px, y - 1.1, z]
  }, '#565c61', { flip: true })
  pen.sheet('slot', n, 1, (a, b) => at(x(a), 0, b * (roof(x(a), 0) - 1.2)), '#98a3a5', { metres: (a, b) => [a * 302, b * (roof(x(a), 0) - 1.2)] })
  pen.sheet('ribbed', n, 1, (a, b) => at(-x(a), 1, b * roof(x(a), 1)), '#7d8388', { metres: (a, b) => [a * 302, b * 10] })
  for (const side of [-1, 1]) pen.sheet('ribbed', 4, 1, (a, b) => at(side * half, side > 0 ? a : 1 - a, b * roof(half, side > 0 ? a : 1 - a)), '#7d8388', { metres: (a, b) => [a * deep, b * 5] })
  // and what is parked before it
  if (!whole) return
  for (const [px, z, turn] of [[-70, 52, 0.5], [20, 50, 0.35]] as const) jet(pen.within(px, 0, z, turn), 0, { body: 'hull', white: WHITE, fin: ['#31566b', '#8a8f94'][(px + 70) / 90], sweep: '#c9cbcd' })
}

/** A dark helicopter by the end of the terminal. */
function helicopter({ k }: Work) {
  const pen = standing(k, [99, 43], 0, 2.5)
  k.group = 'own helicopter'
  const [BLUE, GLASS] = ['#1f2c3a', '#141b21']
  const hull = (grow: number) => (a: number, b: number) => {
    const t = a * Math.PI * 2
    const fat = Math.sin(Math.PI * Math.min(0.995, Math.max(0.005, b))) ** 0.55
    const tail = Math.max(0, (0.45 - b) / 0.45)
    const r = (0.95 * fat + grow) * (1 - 0.55 * tail)
    return [Math.sin(t) * r, 1.5 + tail * 0.35 + Math.cos(t) * r * 0.92, mix(-3.1, 3.3, b)] as const
  }
  pen.sheet('gloss', 22, 20, hull(0), BLUE)
  for (const [p, q, s, t] of [[-0.22, -0.02, 0.72, 0.955], [0.02, 0.22, 0.72, 0.955], [0.15, 0.3, 0.47, 0.7], [-0.3, -0.15, 0.47, 0.7]] as const) pen.sheet('gloss', 5, 5, (a, b) => hull(0.012)(mix(p, q, a), mix(s, t, b)), GLASS)
  pen.turned('gloss', [0, 2, -2.4], [0, 2.45, -7.6], [[0.42, 0], [0.16, 5.1], [0, 5.25]], BLUE, 12)
  pen.soft('gloss', [-0.55, 2.2, -1.7], [0.55, 2.95, 1], BLUE, 0.5, 8)
  pen.soft('gloss', [-0.07, 1.9, -8], [0.07, 3.9, -7], '#a48bb0', 0.6, 6)
  pen.soft('gloss', [-1.1, 2.35, -6.9], [1.1, 2.43, -6.45], BLUE, 0.5, 5)
  pen.bar('steel', [0, 2.9, -0.2], [0, 3.35, -0.2], 0.09, '#6b7075', 8)
  for (let i = 0; i < 4; i++) {
    const t = i * Math.PI / 2 + 0.5
    pen.tube('iron', [[0, 3.33, -0.2], [Math.sin(t) * 2.6, 3.35, Math.cos(t) * 2.6 - 0.2], [Math.sin(t) * 5.3, 3.12, Math.cos(t) * 5.3 - 0.2]], [0.09, 0.08, 0.06], '#2a2d30', 5, 3)
  }
  for (const side of [-1, 1]) {
    pen.tube('iron', [[side * 1.05, 0.1, -1.9], [side * 1.05, 0.06, 1.6], [side * 1.05, 0.24, 2.3]], [0.045, 0.045, 0.04], '#3a3f44', 6, 3)
    for (const z of [-1, 1.1]) pen.bar('iron', [side * 1.05, 0.08, z], [side * 0.6, 0.85, z], 0.04, '#3a3f44', 5)
  }
}

/** Woods at the edge of the field and on the ridge beyond: a broken line of crowns, which a finish cuts out of a plain band, and mist that lies before it. */
function woods({ to, at, whole }: Work) {
  const random = chance(1066)
  const bands = (finish: string, lines: readonly { away: number; turns: readonly [number, number]; high: number; tone: number; round?: Spot }[], casts: false) => {
    const [position, normal, metres, color]: number[][] = [[], [], [], []]
    for (const { away, turns: [t0, t1], high, tone, round: [ou, ov] = [0, 0] } of lines) {
      const n = Math.ceil((t1 - t0) / (whole ? 5 : 8))
      let run = random() * 900
      const spots = Array.from({ length: n + 1 }, (_, i): Spot => {
        const [u, v] = from(mix(t0, t1, i / n), away * (1 + 0.1 * Math.sin(i * 1.7 + away) + 0.05 * Math.sin(i * 0.6)))
        return [ou + u, ov + v]
      })
      for (let i = 0; i < n; i++) {
        const [[a, b], [c, d]] = [spots[i], spots[i + 1]]
        const on = run + Math.hypot(c - a, d - b)
        const long = Math.hypot(a, b)
        const [y0, y1] = [at(a, b) - 2, at(c, d) - 2]
        for (const [u, v, y, s, h] of [[c, d, y1, on, 0], [a, b, y0, run, 0], [a, b, y0 + high, run, 1], [c, d, y1, on, 0], [a, b, y0 + high, run, 1], [c, d, y1 + high, on, 1]]) {
          position.push(u, y, v)
          normal.push(-a / long * 0.8, 0.6, -b / long * 0.8)
          metres.push(s, h)
          const shade = finish === 'mist' ? Math.min(1, (u === a ? i : i + 1) / 4, (n - (u === a ? i : i + 1)) / 4) : tone // mist thins out at its ends
          color.push(shade, shade, shade)
        }
        run = on
      }
    }
    if (position.length) to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3) }), { name: `own ${finish}`, frame: 'building', finish, casts })
  }
  bands('treeline', [
    { away: 1380, turns: [60, 300], high: 24, tone: 0.95 }, { away: 1650, turns: [60, 330], high: 30, tone: 1.1 }, { away: 2300, turns: [40, 352], high: 42, tone: 1.3 }, { away: 3200, turns: [100, 300], high: 52, tone: 1.5 }, { away: 560, turns: [55, 104], high: 21, tone: 0.9 },
  ], false)
  bands('mist', [{ away: 300, turns: [128, 262], high: 7, tone: 1 }, { away: 480, turns: [120, 250], high: 9, tone: 1 }, { away: 1200, turns: [95, 290], high: 22, tone: 1 }, { away: 150, turns: [215, 352], high: 7, tone: 1, round: WATCHER }, { away: 240, turns: [222, 350], high: 13, tone: 1, round: WATCHER }], false)
}

export function far(work: Work) {
  across(work)
  woods(work)
  if (work.whole) helicopter(work)
}

/** Two more jets, one on the next stand and one before the far row. */
export function others({ k, whole }: Work) {
  k.group = 'own other jets'
  jet(standing(k, NEXT.at, 0, NEXT.turn, NEXT.size), whole ? 1 : 0, { body: 'hull', white: WHITE, fin: '#2f4f63', sweep: '#8fb0bd' })
  if (!whole) return
  jet(standing(k, [-196, 18], 0, 0.1, 0.9), 0, { body: 'hull', white: WHITE, fin: '#8a8f94', sweep: '#d7d9da' })
  jet(standing(k, [-440, 20], 0, 0.1), 0, { body: 'hull', white: WHITE, fin: '#7a2f35', sweep: '#c98a86' })
}
