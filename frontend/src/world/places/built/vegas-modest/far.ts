import { Color } from 'three'
import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { axesOf } from '../ground'
import type { Work } from '../kind'
import { TURN } from './measures'

// What lies beyond the slope: a wide plain with a city as a net of lights, a knot of tall slabs in its middle, and long bare ranges on the far
// side with the sun over them. All of it is made up. An angle is counted from straight behind the house, to the right for whoever looks there.

const RAD = Math.PI / 180
const { toMap } = axesOf(TURN)
const spot = (turn: number, far: number) => [Math.sin(turn * RAD) * far, -Math.cos(turn * RAD) * far] as const
/** Where the city begins and ends, and how far round it reaches to either side. */
const [NEAR, FAR, SIDE] = [1700, 14300, 78]
/** The sun as somebody arrives: how far round and how high. */
const SUN = { turn: -8, up: 9, far: 19_200 } as const

function plain({ to, at, detail }: Work) {
  const random = chance(90)
  const [position, metres, share]: number[][] = [[], [], []]
  const [N, M] = [36, 22]
  const grid = Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => {
    const [turn, far] = [(i / N * 2 - 1) * SIDE, NEAR * (FAR / NEAR) ** (j / M)]
    const [u, v] = spot(turn, far)
    return { u, v, y: at(u, v) + 3 + far * 1.2e-3, s: smooth(SIDE, SIDE * 0.8, Math.abs(turn)) * smooth(0, 0.3, j / M) * smooth(1, 0.94, j / M) }
  }))
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const { u, v, y, s } = grid[j + q][i + p]
    position.push(u, y, v)
    metres.push(...toMap(u, v)) // its streets run north and east, and so askew to the house
    share.push(s)
  }
  to.add(shapeOf({ position: values(position, 3), metres: values(metres, 2), share: values(share, 1) }), { name: 'own plain', frame: 'building', finish: 'carpet' })

  const [spots, across, tint]: number[][] = [[], [], []]
  const COLOURS = ['#ffc27a', '#ffb25e', '#ffc98a', '#fff0d8', '#ffe2bc', '#ffd2a0', '#dfe8ff'].map((each) => new Color(each).toArray())
  const whole = detail.garden === 'whole'
  const dot = (u: number, y: number, v: number, size: number, bright = 1, colour = COLOURS[Math.floor(random() ** 1.4 * COLOURS.length)]) => {
    const own = random()
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      spots.push(u, y, v)
      across.push(s, t, size * (whole ? 1 : 1.45), own)
      tint.push(...colour.map((value) => value * bright))
    }
  }
  const count = whole ? 9500 : detail.shadows ? 4200 : 2600
  const { toBuilding } = axesOf(TURN)
  for (let i = 0; i < count; i++) {
    let [x, z] = toMap(...spot((random() * 2 - 1) * SIDE * 0.95, 2100 * (13_600 / 2100) ** (random() ** 0.7)))
    if (i % 5 < 4) { // on a street of the same net as the glow has, three parts of four on the wide ones
      const every = i % 5 < 3 ? 800 : 200
      if (i % 2) x = Math.round(x / every) * every
      else z = Math.round(z / every) * every
    }
    const [u, v] = toBuilding(x, z)
    dot(u, at(u, v) + 9 + Math.hypot(u, v) * 0.002, v, 0.5 + random() ** 3 * 0.8, 0.5 + random() * 0.7)
  }
  for (let i = 0; i < count / 60; i++) { // a few at the foot of the slope
    const [u, v] = spot((random() * 2 - 1) * SIDE, 900 + random() * 1300)
    dot(u, at(u, v) + 5, v, 0.6 + random() * 0.5, 0.8)
  }
  for (const { u, v, y, high, wide } of TOWERS.map((each) => stood(each, at))) for (let i = 0; i < 3; i++) dot(u + (random() - 0.5) * wide, y + high * (0.2 + random() * 0.8), v + 60, 1.3 + random(), 0.55, [COLOURS[0], COLOURS[3], [1, 0.42, 0.6], [0.45, 0.6, 1]][Math.floor(random() ** 1.6 * 4)])
  to.add(shapeOf({ position: values(spots, 3), across: values(across, 4), tint: values(tint, 3) }), { name: 'own city lights', frame: 'building', finish: 'sparks' })
}

/** The tall slabs, in a loose row that runs across the view: an angle, how far, how high and how wide. Nobody's hotels. */
const TOWERS = Array.from({ length: 23 }, (_, i) => {
  const random = chance(7100 + i * 3)
  return { turn: 24 + i * 0.36 + random() * 0.3, far: 11_200 + random() * 900, high: 80 + random() ** 1.3 * 130, wide: 46 + random() * 60, tone: i }
})
const stood = ({ turn, far, ...more }: (typeof TOWERS)[number], at: Work['at']) => {
  const [u, v] = spot(turn, far)
  return { ...more, u, v, y: at(u, v) }
}

class Backdrop {
  readonly position: number[] = []
  readonly tint: number[] = []
  readonly noon: number[] = []
  readonly across: number[] = []

  corner(p: readonly number[], dusk: Color, noon: Color, q: readonly number[]) {
    this.position.push(...p)
    this.tint.push(...dusk.toArray())
    this.noon.push(...noon.toArray())
    this.across.push(...q)
  }
}

function towers({ at }: Work, drop: Backdrop) {
  for (const each of TOWERS) {
    const { u, v, y, high, wide, tone } = stood(each, at)
    const dusk = new Color(['#8c6a78', '#a07a72', '#77688a', '#96707e'][tone % 4]).multiplyScalar(0.62)
    const noon = new Color(['#b9b4b4', '#c6bdb2', '#a9abb6', '#bcaea4'][tone % 4])
    const deep = 22
    const turn = tone % 3 ? 0.25 : -0.5
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [u + a * wide / 2 * c + b * deep / 2 * s, v - a * wide / 2 * s + b * deep / 2 * c])
    for (let i = 0; i < 4; i++) {
      const [p, q] = [corners[i], corners[(i + 1) % 4]]
      const long = i % 2 ? deep : wide
      const shade = i % 2 ? 0.8 : 1
      for (const [x, up] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) drop.corner([x ? q[0] : p[0], y - 5 + up * (high + 5), x ? q[1] : p[1]], dusk.clone().multiplyScalar(shade), noon.clone().multiplyScalar(shade), [x * long, up * high, 1 + tone])
    }
  }
}

/** Three ranges, one behind another: how far off, how high over the eye in degrees, and their colours by dusk and by day. */
const RANGES = [
  { far: 18_600, up: 1.62, seed: 1.7, dusk: '#6f6088', noon: '#9a97a3' }, { far: 17_200, up: 1.02, seed: 4.1, dusk: '#5f5279', noon: '#92888b' }, { far: 15_400, up: 0.42, seed: 9.3, dusk: '#584765', noon: '#94826f' },
] as const
function mountains({ at }: Work, drop: Backdrop) {
  const low = at(...spot(0, 13_000))
  RANGES.forEach(({ far, up, seed, dusk, noon }, layer) => {
    const N = 340
    const top = (turn: number) => {
      const x = turn * 0.16 + seed
      const rough = Math.abs(Math.sin(x * 2.1 + Math.sin(x * 1.3) * 2)) * 0.34 + Math.abs(Math.sin(x * 5.3 + 1)) * 0.2 + Math.abs(Math.sin(x * 12.7 + seed)) * 0.1 + Math.abs(Math.sin(x * 29 + Math.sin(x * 9))) * 0.055 + Math.abs(Math.sin(x * 67)) * 0.02
      const whole = layer ? 0.55 + 0.45 * Math.sin(turn * 0.055 + seed * 2) : 1 - 0.42 * smooth(6, 60, Math.abs(turn - 3))
      return Math.tan(up * (0.5 + rough * 0.85) * whole * RAD) * far * smooth(100, 84, Math.abs(turn))
    }
    const [peak, foot] = [new Color(dusk).multiplyScalar(0.72), new Color(dusk).lerp(new Color('#c47f78'), 0.5).multiplyScalar(0.72)]
    const [bare, dim] = [new Color(noon), new Color(noon).lerp(new Color('#c3c4cc'), 0.45)]
    for (let i = 0; i < N; i++) {
      const [a, b] = [(i / N * 2 - 1) * 100, ((i + 1) / N * 2 - 1) * 100]
      for (const [which, high] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const turn = which ? b : a
        const [u, v] = spot(turn, far)
        const y = high ? top(turn) : low - 60
        drop.corner([u, y, v], high ? peak : foot, high ? bare : dim, [turn * 4, y / 55, 0])
      }
    }
  })
}

/** Soft light in the air, as sheets that face whoever arrives. The sun is one of them. */
function sun({ to }: Work) {
  const [position, across, tint]: number[][] = [[], [], []]
  const [u, v] = spot(SUN.turn, SUN.far * Math.cos(SUN.up * RAD))
  const r = 900
  const [c, s] = [Math.cos(SUN.turn * RAD), Math.sin(SUN.turn * RAD)]
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    position.push(u + a * r * c, Math.sin(SUN.up * RAD) * SUN.far + b * r, v + a * r * s)
    across.push(a, b, 2)
    tint.push(1, 0.66, 0.32)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3), tint: values(tint, 3) }), { name: 'own sun', frame: 'building', finish: 'haze' })
}

export function far(work: Work) {
  const drop = new Backdrop()
  mountains(work, drop)
  towers(work, drop)
  const { position, tint, noon, across } = drop
  work.to.add(shapeOf({ position: values(position, 3), tint: values(tint, 3), noon: values(noon, 3), across: values(across, 3) }), { name: 'own ranges', frame: 'building', finish: 'ranges' })
  plain(work)
  sun(work)
}
