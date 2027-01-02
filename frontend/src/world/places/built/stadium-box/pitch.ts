import { PlaneGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import { type Dress, person, type Posed, Soft } from './figures'
import { behind, BLOCKS, CREAM, CU, CV, PITCH, PLUM } from './measures'
import { bar, type Stage } from './stage'

/** The turf with its lines, and the grey track round it out to the front rows. */
function ground(stage: Stage) {
  const [half, deep] = [57.5, 37.5]
  const corner = (u: number, v: number) => [[CU + u, 0.12, CV + v], [u, v]] as const
  const turf = [corner(-half, deep), corner(half, deep), corner(half, -deep), corner(-half, deep), corner(half, -deep), corner(-half, -deep)]
  stage.add(shapeOf({ position: values(turf.flatMap(([at]) => at), 3), normal: values(turf.flatMap(() => [0, 1, 0]), 3), metres: values(turf.flatMap(([, m]) => m), 2) }), { name: 'pitch', finish: 'pitch', receives: true })
  const { k, done } = stage.kit('track')
  const ring = Array.from({ length: BLOCKS }, (_, i): Spot => { const [u, , v] = behind(i, 0.2, 0); return [u, v] })
  k.cap('painted', ring, 0.06, '#5f6369')

  // a low plain board round it, in our two colours, lit from within
  const [a, b] = [half + 1.2, deep + 1.6]
  const side = (from: Spot, to: Spot, n: number, out: Spot) => {
    for (let i = 0; i < n; i++) {
      const at = (t: number, y: number, back: number): Point => [CU + from[0] + (to[0] - from[0]) * t + out[0] * back, y, CV + from[1] + (to[1] - from[1]) * t + out[1] * back]
      const [s, t] = [i / n, (i + 1) / n]
      k.quad('lit', at(t, 0.06, 0), at(s, 0.06, 0), at(s, 0.95, 0.12), at(t, 0.95, 0.12), Math.floor(i / 2) % 2 ? '#3a1c4c' : '#4b3a58')
      k.quad('skin', at(s, 0.06, 0.24), at(t, 0.06, 0.24), at(t, 0.95, 0.12), at(s, 0.95, 0.12), '#22232a')
    }
  }
  side([-a, b], [a, b], 18, [0, 1])
  side([a, b], [a, -b], 12, [1, 0])
  side([a, -b], [-a, -b], 18, [0, -1])
  side([-a, -b], [-a, b], 12, [-1, 0])

  // the two benches under their glass, on the far side, and the flags at the corners
  for (const way of [-1, 1]) {
    const [u, v] = [CU + way * 14, CV - 41.5]
    k.box('skin', [u - 6, 0, v - 1.2], [u + 6, 0.35, v + 0.6], '#3d4047')
    for (let i = 0; i < 12; i++) k.box('skin', [u - 5.7 + i * 0.96, 0.35, v - 0.9], [u - 4.95 + i * 0.96, 1.25, v - 0.7], '#6b1a1e', '')
    for (let i = 0; i < 5; i++) {
      const at = (n: number): Point => { const t = n / 5 * 1.9; return [0, 0.3 + Math.sin(t) * 1.95, v - 1.2 + (1 - Math.cos(t)) * 1.25] }
      const [[, y0, v0], [, y1, v1]] = [at(i), at(i + 1)]
      k.quad('clear', [u - 6, y0, v0], [u + 6, y0, v0], [u + 6, y1, v1], [u - 6, y1, v1], '#9fb2ba')
    }
    for (const s of [-1, 1]) {
      const [x, z] = [CU + way * PITCH.long / 2, CV + s * PITCH.wide / 2]
      bar(k, 'skin', [x, 0.1, z], [x, 1.65, z], 0.03, '#f2efe6', 4)
      k.tri('canvas', [x, 1.2, z], [x + 0.45, 1.42, z], [x, 1.62, z], PLUM)
    }
  }
  done()
}

/** White posts with a square net behind them. */
function goals(stage: Stage) {
  const { k, done } = stage.kit('goals')
  for (const way of [-1, 1]) {
    const u = CU + way * PITCH.long / 2
    const [half, high, back] = [3.66, 2.44, 2.1]
    const post = (a: Point, b: Point, r = 0.06) => bar(k, 'skin', a, b, r, '#f2f0ea', 6)
    for (const s of [-1, 1]) {
      post([u, 0.1, CV + s * half], [u, high + 0.12, CV + s * half])
      bar(k, 'skin', [u + way * back, 0.1, CV + s * (half + 0.3)], [u + way * back, 2.9, CV + s * (half + 0.3)], 0.035, '#50545c', 4)
    }
    post([u, high + 0.06, CV - half], [u, high + 0.06, CV + half])
    const net = (a: Point, b: Point, c: Point, d: Point) => {
      const [w, h] = [Math.hypot(b[0] - a[0], b[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])]
      k.quad('netting', a, b, c, d, '#f4f4f2', [[0, 0], [w, 0], [w, h], [0, h]])
    }
    const [x, t, f] = [u + way * back, high + 0.1, 0.13]
    net([x, f, CV - half], [x, f, CV + half], [x, t - 0.1, CV + half], [x, t - 0.1, CV - half])
    net([u, t, CV - half], [u, t, CV + half], [x, t - 0.1, CV + half], [x, t - 0.1, CV - half])
    for (const s of [-1, 1]) net([u, f, CV + s * half], [x, f, CV + s * half], [x, t - 0.1, CV + s * half], [u, t, CV + s * half])
  }
  done()
}

const SHIRTS: Record<'plum' | 'cream' | 'keeper' | 'official', Omit<Dress, 'skin' | 'hair'>> = {
  plum: { top: '#a45fe0', legs: PLUM, shorts: '#fffaf0', socks: '#a45fe0', coat: false }, cream: { top: '#fff6de', legs: CREAM, shorts: '#20222c', socks: '#fff6de', coat: false },
  keeper: { top: '#ffae1a', legs: '#c98a1e', shorts: '#2c2013', socks: '#ffae1a', coat: false }, official: { top: '#15171b', legs: '#15171b', shorts: '#15171b', socks: '#15171b', coat: false },
}
const RUN: Posed = { lean: 0.22, hips: [0, 0.92, 0], feet: [[-0.1, 0.1, 0.42], [0.1, 0.42, -0.5]], hands: [[-0.3, 1.05, -0.26], [0.24, 1.2, 0.34]], elbows: [[-0.5, -0.4, -1], [0.5, -0.6, -0.6]] }
const STRIDE: Posed = { lean: 0.14, feet: [[-0.1, 0.16, -0.38], [0.1, 0.08, 0.3]], hands: [[-0.26, 1.15, 0.28], [0.32, 1.0, -0.2]], elbows: [[-0.5, -0.5, -0.7], [0.5, -0.4, -1]] }
const WAIT: Posed = { lean: 0.18, hips: [0, 0.9, 0], feet: [[-0.2, 0.07, 0.06], [0.2, 0.07, -0.02]], hands: [[-0.36, 0.92, 0.16], [0.36, 0.92, 0.16]] }
const KICK: Posed = { lean: -0.12, aside: -0.14, hips: [0, 0.94, 0], feet: [[-0.08, 0.08, 0.02], [0.14, 0.38, 0.72]], hands: [[-0.62, 1.24, 0.22], [0.5, 1.1, -0.34]], elbows: [[-0.3, -1, 0], [0.3, -1, 0]] }
const FLAG: Posed = { feet: [[-0.12, 0.07, 0], [0.12, 0.07, 0]], hands: [[-0.26, 0.86, 0.06], [0.3, 2.02, 0.1]], elbows: [[-0.4, 0, -1], [1, 0, 0]] }
/** At full stretch for the corner of his goal, a metre off the grass. */
const DIVE: Posed = { aside: 1.25, lean: 0.1, hips: [0.3, 1.0, 0], feet: [[-0.62, 0.72, -0.1], [-0.5, 0.42, 0.1]], hands: [[1.42, 1.78, 0.16], [1.5, 1.6, 0.2]], elbows: [[0, 1, 0], [0, -1, 0]], look: [0, 0] }
const SLIDE: Posed = { lean: -0.5, hips: [0, 0.34, -0.1], feet: [[-0.1, 0.12, 0.74], [0.16, 0.1, 0.3]], hands: [[-0.5, 0.1, -0.4], [0.5, 0.7, -0.1]] }
const CHEER: Posed = { lean: 0.02, feet: [[-0.14, 0.07, 0.1], [0.14, 0.1, -0.16]], hands: [[-0.38, 1.85, 0.1], [0.38, 1.85, 0.1]], elbows: [[-1, 0, 0], [1, 0, 0]] }
const POSES = { dive: DIVE, slide: SLIDE, cheer: CHEER, run: RUN, stride: STRIDE, wait: WAIT, kick: KICK, flag: FLAG }

interface Player { kit: keyof typeof SHIRTS; pose: keyof typeof POSES; u: number; v: number; turn: number }
const WEST = Math.PI * 1.5
/** Where everybody is as the ball leaves the foot: plum shoot at the west goal, and cream defend it. */
const PLAYERS: Player[] = [
  ...'kick -38.5 6 .35/cheer -41.5 -7.5 .9/run -43.5 12.5 -.3/stride -33 -3 .1/stride -30 15 .2/cheer -27 4 0/stride -16 -9 0/wait -11 15 0/wait 4 -12 0/wait 8 6 0'.split('/').map((each) => ({ kit: 'plum' as const, each })),
  ...'slide -40.4 7.6 2.4/run -45.5 2 2.6/wait -46.5 -5.5 2.4/stride -43.5 9.5 2.5/stride -35.5 -7 2.9/stride -35 10 2.6/wait -25 -1 3/stride -21 8 2.8/wait -12 1 3.1/wait 1 -3 3.1'.split('/').map((each) => ({ kit: 'cream' as const, each })),
].map(({ kit, each }): Player => {
  const [pose, u, v, turn] = each.split(' ')
  return { kit, pose: pose as Player['pose'], u: Number(u), v: Number(v), turn: WEST + Number(turn) }
}).concat([
  { kit: 'keeper', pose: 'dive', u: -50.9, v: 0.4, turn: WEST + Math.PI }, { kit: 'keeper', pose: 'wait', u: 36, v: 0, turn: WEST },
  { kit: 'official', pose: 'run', u: -27, v: -8, turn: WEST + 0.4 }, { kit: 'official', pose: 'flag', u: -41, v: 35.2, turn: Math.PI }, { kit: 'official', pose: 'stride', u: 20, v: -35.4, turn: WEST },
])
const TONES = ['#c98f6c', '#8a5a3e', '#d8a888', '#5c3a28', '#a8714f']

/** The match, the ball in the air before the far corner of the goal area, and four faint shades under everybody. */
function match(stage: Stage) {
  const { detail, whole } = stage
  const soft = new Soft()
  const random = chance(1966)
  const shades: Stand[] = []
  const under = (u: number, v: number, size = 1) => { for (let i = 0; i < 4; i++) shades.push({ at: [CU + u, 0.14 + stage.floor, CV + v], turn: Math.PI / 4 + i * Math.PI / 2 + (u + v) * 0.004, size }) }
  for (const { kit, pose, u, v, turn } of PLAYERS) {
    soft.place = { at: [CU + u, 0.1, CV + v], turn, size: 1.1 + random() * 0.06 }
    person(soft, { ...SHIRTS[kit], skin: TONES[Math.floor(random() * 5)], hair: ['#1b1512', '#3a2a20', '#6b4a2c'][Math.floor(random() * 3)], shoes: '#e8e4da' }, POSES[pose], detail.corners && u > -22 ? 8 : detail.mouldings ? 7 : detail.shadows ? 6 : 4)
    under(u, v)
  }
  // the ball on its way to the far top corner, as light as a lamp, or nobody in the stands would find it
  const ball = stage.kit('ball')
  ball.k.lathe('lit', CU - 48.9, CV + 2.5, Array.from({ length: 7 }, (_, i): [number, number] => { const t = (i / 6 - 0.5) * Math.PI; return [Math.cos(t) * 0.19, 2.15 + Math.sin(t) * 0.19] }), '#fffdf4', 9)
  ball.done()
  under(-48.9, 2.5, 0.35)
  // the flag that one of them holds up
  soft.place = { at: [CU - 41, 0.1, CV + 35.2], turn: Math.PI, size: 1 }
  soft.tube([[0.3, 1.9, 0.1], [0.34, 2.75, 0.14]], [0.014, 0.012], '#e6e4de', 4)
  soft.skin([[[0.32, 2.72, 0.13], [0.32, 2.38, 0.12]], [[0.72, 2.66, 0.2], [0.72, 2.34, 0.18]]].map((ring) => [...ring, ...[...ring].reverse().map(([x, y, z]): Point => [x, y, z + 0.01])]) as unknown as Point[][], '#e07a1e', { ends: false })
  // those at the benches, and the stewards who watch the stands and not the match
  const others = whole ? 30 : detail.shadows ? 10 : 0
  for (let i = 0; i < others; i++) {
    const bench = i % 5 < 2
    const along = (i / others - 0.5) * 108 + random() * 3
    const far = i % 2 ? -1 : 1
    const [u, v] = bench ? [(i % 2 ? -1 : 1) * (9 + random() * 10), -39.6 - random() * 0.4] : [along, far * 41.8]
    soft.place = { at: [CU + u, 0.06, CV + v], turn: bench ? 0 : (far > 0 ? 0 : Math.PI) + random() * 0.4, size: 0.97 + random() * 0.08 }
    person(soft, bench ? { top: i % 2 ? '#3a2348' : '#4b4a46', legs: '#1e2026', skin: TONES[i % 5], hair: '#2a1f18' } : { top: '#d8862a', legs: '#20242c', skin: TONES[i % 5], hair: '#2a1f18' }, {}, 6)
  }
  stage.add(soft.shape(), { name: 'players', finish: 'skin', receives: false })
  stage.to.crowd(stage.to.shape('shade', () => fromGeometry(new PlaneGeometry(0.8, 4.6).rotateX(-Math.PI / 2).translate(0, 0, -2.2), ['position', 'uv'])), shades, { name: 'shades', frame: 'building', finish: 'shade' })
}

export function pitch(stage: Stage) {
  ground(stage)
  goals(stage)
  match(stage)
}
