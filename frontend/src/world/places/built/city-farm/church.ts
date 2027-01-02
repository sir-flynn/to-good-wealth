import type { Point, Spot } from '../../kit/building/Faces'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { disc, framed, railed } from './make'
import { CHURCH } from './measures'
import { block, boxIn } from './town'

const [FLINT, DRESSED, TILE, GLASS, LOUVRE] = ['#a9a698', '#c6c0b0', '#8a5a44', '#262b33', '#3a342d']

/** The old church of the sailors across the road: a square tower in three stages, and a long low nave behind it. */
export function church(work: Work) {
  const { k, at, whole, detail } = work
  const f = framed(CHURCH.tower, -CHURCH.turn)
  const y = at(...CHURCH.tower)
  k.group = 'own church'
  const H = 3.7
  const stages = [[0, 9.2, 0], [9.2, 16.4, 0.16], [16.4, 23.2, 0.32]] as const

  /** An opening with a pointed head, its pale frame round it, and what is within. */
  const lancet = (W: Wall, s: number, low: number, wide: number, high: number, fill: string, lights = 1, finish = 'plain', out = 0.02) => {
    const shape = (w: number, top: number, foot: number, depth: number, name: string, colour: string) => {
      const spring = top - w * 0.95
      const edge: Point[] = []
      for (let i = 0; i <= 6; i++) { // two arcs that meet over the middle
        const t = i / 6
        edge.push(W.at(s + w / 2 * Math.cos(t * 1.05) ** 1 * (1 - t ** 3 * 0.02) * (1 - t) ** 0.55, spring + (top - spring) * Math.sin(t * 1.5708), depth))
      }
      const left = edge.map((_, i): Point => {
        const t = i / 6
        return W.at(s - w / 2 * Math.cos(t * 1.05) * (1 - t ** 3 * 0.02) * (1 - t) ** 0.55, spring + (top - spring) * Math.sin(t * 1.5708), depth)
      })
      k.quad(name, W.at(s + w / 2, foot, depth), W.at(s - w / 2, foot, depth), W.at(s - w / 2, spring, depth), W.at(s + w / 2, spring, depth), colour)
      for (let i = 0; i < 6; i++) k.quad(name, edge[i], left[i], left[i + 1], edge[i + 1], colour)
    }
    shape(wide + 0.5, low + high + 0.34, low - 0.2, out, 'ashlar', DRESSED)
    shape(wide, low + high, low, out + 0.02, finish, fill)
    if (finish === 'plain' && lights === 0) for (let i = 0; i < 7; i++) k.face('ashlar', W, s - wide / 2 + 0.08, s + wide / 2 - 0.08, low + 0.2 + i * (high - wide) / 7, low + 0.32 + i * (high - wide) / 7, out + 0.04, '#6f675b')
    for (let i = 1; i < lights; i++) { // the stone bars of its tracery
      const x = s - wide / 2 + i * wide / lights
      k.face('ashlar', W, x - 0.06, x + 0.06, low, low + high - wide * (0.34 + 0.3 * Math.abs(i / lights - 0.5)), out + 0.05, DRESSED)
    }
    if (lights > 1) k.face('ashlar', W, s - wide / 2, s + wide / 2, low + high - wide * 0.95 - 0.06, low + high - wide * 0.95 + 0.06, out + 0.05, DRESSED)
  }
  /** Square teeth along the top of a wall. */
  const battlements = (ring: readonly Spot[], low: number, tooth: number, high: number, closed = true) => ring.forEach((a, i) => {
    if (!closed && i === ring.length - 1) return
    const W = wall(a, ring[(i + 1) % ring.length])
    k.block('rubble', W, 0, W.length, low, low + high * 0.5, -0.35, 0.05, FLINT)
    const n = Math.max(2, Math.round(W.length / tooth / 2))
    for (let t = 0; t <= n; t++) {
      const s = t * W.length / n
      const [p, q] = [Math.max(0, s - tooth / 2), Math.min(W.length, s + tooth / 2)]
      k.block('rubble', W, p, q, low + high * 0.5, low + high, -0.35, 0.05, FLINT)
      k.block('ashlar', W, p - 0.04, q + 0.04, low + high, low + high + 0.12, -0.39, 0.1, DRESSED)
    }
    k.block('ashlar', W, 0, W.length, low - 0.2, low, 0, 0.16, DRESSED)
  })

  for (const [low, high, inset] of stages) {
    const ring = boxIn(f, -H + inset, -H + inset, H - inset, H - inset)
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % 4])
      k.face('rubble', W, 0, W.length, y + low - (low ? 0 : 1), y + high, 0, FLINT)
      if (low) k.block('ashlar', W, -0.1, W.length + 0.1, y + low - 0.12, y + low + 0.16, -0.05, 0.14, DRESSED)
      const middle = W.length / 2
      if (low > 16) for (const s of [-1.15, 1.15]) lancet(W, middle + s, y + low + 1.2, 1.25, 4.1, LOUVRE, 0)
      else if (low > 9) {
        if (i % 2 === 0 || i === 3) { // a clock to the west, the north and the south
          const face = (x: number, up: number): Point => W.at(middle - x, y + 13.6 + up, 0.1)
          disc(k, 'ashlar', face, [0, 0], [1.25, 1.25], DRESSED, { sides: 22 })
          disc(k, 'painted', (x, up) => W.at(middle - x, y + 13.6 + up, 0.12), [0, 0], [1.08, 1.08], '#26405f', { sides: 22 })
          const gold = (x: number, up: number): Point => W.at(middle - x, y + 13.6 + up, 0.15)
          for (let h = 0; h < 12; h++) disc(k, 'gilt', gold, [Math.sin(h * 0.5236) * 0.88, Math.cos(h * 0.5236) * 0.88], [0.035, 0.11], '#d9b04e', { sides: 4, turn: -h * 0.5236 })
          disc(k, 'gilt', gold, [0.17, 0.2], [0.05, 0.3], '#d9b04e', { sides: 5, turn: -0.7 })
          disc(k, 'gilt', gold, [-0.3, 0.22], [0.04, 0.44], '#d9b04e', { sides: 5, turn: 0.94 })
        }
      } else if (i === 3) { // the great west door, and the window over it
        lancet(W, middle, y + 0.1, 2, 3.5, '#4a3324', 1, 'boards')
        lancet(W, middle, y + 4.6, 2.5, 4, GLASS, 3, 'lit')
      }
    })
  }
  battlements(boxIn(f, -H + 0.3, -H + 0.3, H - 0.3, H - 0.3), y + 23.4, 0.95, 1.5)
  k.cap('lead', boxIn(f, -H + 0.3, -H + 0.3, H - 0.3, H - 0.3), y + 23.6, '#8b8c8c')
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    // buttresses stand at the angles and step back twice, and a small pinnacle ends each corner
    const g = framed(f(x * (H - 0.1), z * (H - 0.1)), -CHURCH.turn - 45)
    for (const [high, out] of [[9, 1.5], [15.8, 1.1], [21.5, 0.75]]) block(k, 'rubble', boxIn(g, (x * z > 0 ? -0.5 : -out), (x * z > 0 ? -out : -0.5), (x * z > 0 ? 0.5 : out), (x * z > 0 ? out : 0.5)), y - 1, y + high, FLINT, DRESSED)
    const p = f(x * (H - 0.45), z * (H - 0.45))
    k.lathe('ashlar', p[0], p[1], [[0.42, y + 24], [0.42, y + 25.3], [0.5, y + 25.35], [0, y + 26.9]], DRESSED, 4)
  }
  // a stair turret in one corner, and the white pole without a flag
  const stair = f(H - 0.5, -H + 0.5)
  k.lathe('rubble', stair[0], stair[1], [[1.25, y - 1], [1.25, y + 26], [1.35, y + 26.1], [1.35, y + 26.5], [0, y + 27.2]], FLINT, 8)
  k.lathe('painted', f(0, 0)[0], f(0, 0)[1], [[0.09, y + 23.5], [0.05, y + 32], [0.13, y + 32.05], [0, y + 32.3]], '#e6e1d6', 6)

  // the nave with an aisle on either side, a lower chancel, and roofs of brown tiles
  const [NAVE, END] = [5, 31]
  const roof = (x0: number, x1: number, z0: number, z1: number, a: number, b: number) => { // a slope from the height a at z0 to b at z1
    const p = (x: number, up: number, z: number): Point => [f(x, z)[0], y + up, f(x, z)[1]]
    const q = [p(x0, a, z0), p(x1, a, z0), p(x1, b, z1), p(x0, b, z1)] as const
    if (z0 > z1) k.quad('pantile', ...q, TILE)
    else k.quad('pantile', q[1], q[0], q[3], q[2], TILE)
  }
  for (const s of [-1, 1]) {
    const aisle = s > 0 ? [f(END - 4, 10), f(H, 10)] as const : [f(H, -10), f(END - 4, -10)] as const
    const W = wall(...aisle)
    k.face('rubble', W, 0, W.length, y - 1, y + 5.4, 0, FLINT)
    for (let i = 0; i < 5; i++) {
      const at5 = (i + 0.5) * W.length / 5
      lancet(W, at5, y + 1.6, 2.3, 3.1, i === 1 || i === 3 ? '#8a6a44' : GLASS, 3, 'lit')
      if (i) k.block('rubble', W, i * W.length / 5 - 0.32, i * W.length / 5 + 0.32, y - 1, y + 4.4, 0, 0.85, FLINT)
    }
    battlements([aisle[0], aisle[1]], y + 5.5, 0.8, 0.95, false)
    roof(H, END - 4, s * 9.9, s * NAVE, 5.6, 7.3)
    const clere = s > 0 ? wall(f(END - 2, NAVE), f(H, NAVE)) : wall(f(H, -NAVE), f(END - 2, -NAVE))
    k.face('rubble', clere, 0, clere.length, y + 7.2, y + 9.4, 0, FLINT)
    for (let i = 0; i < 5; i++) k.face('plain', clere, (i + 0.5) * clere.length / 5 - 0.8, (i + 0.5) * clere.length / 5 + 0.8, y + 7.75, y + 8.85, 0.03, GLASS)
    roof(H - 1, END - 1.6, s * (NAVE + 0.35), 0, 9.3, 13)
    roof(END - 2, 39 - H, s * 4, 0, 6.4, 10)
    const chancel = s > 0 ? wall(f(39 - H, 3.8), f(END - 2, 3.8)) : wall(f(END - 2, -3.8), f(39 - H, -3.8))
    k.face('rubble', chancel, 0, chancel.length, y - 1, y + 6.5, 0, FLINT)
    lancet(chancel, chancel.length / 2, y + 1.8, 1.6, 3.4, GLASS, 2, 'lit')
    for (const [x, turn] of [[H, 1], [END - 4, -1]] as const) { // the ends of the aisles
      const E = turn > 0 ? wall(f(x, s > 0 ? 10 : -NAVE), f(x, s > 0 ? NAVE : -10)) : wall(f(x, s > 0 ? NAVE : -10), f(x, s > 0 ? 10 : -NAVE))
      k.face('rubble', E, 0, E.length, y - 1, y + 6.6, 0, FLINT)
    }
  }
  const gable = (x: number, half: number, eaves: number, ridge: number, glazed: boolean) => {
    const W = wall(f(x, -half), f(x, half))
    k.face('rubble', W, 0, W.length, y - 1, y + eaves, 0, FLINT)
    k.tri('rubble', W.at(W.length, y + eaves), W.at(0, y + eaves), W.at(half, y + ridge), FLINT)
    if (glazed) lancet(W, half, y + 2, 3, 5.2, GLASS, 5, 'lit')
  }
  gable(END - 2, NAVE, 9.4, 13, false)
  gable(39 - H, 3.8, 6.5, 10, true)
  // its back to the tower, where the roof of the nave is higher than the tower is wide
  const W = wall(f(H - 0.6, NAVE), f(H - 0.6, -NAVE))
  k.face('rubble', W, 0, W.length, y - 1, y + 9.4, 0, FLINT)
  k.tri('rubble', W.at(W.length, y + 9.4), W.at(0, y + 9.4), W.at(NAVE, y + 13), FLINT)

  // the churchyard: a low wall with railings along the road, a path, and old stones that lean
  k.group = 'own churchyard'
  const line: Spot[] = [[69.5, 24], [69.5, 44]]
  for (const [[u0, v0], [u1, v1]] of [line, [[69.5, 50], [69.5, 72]]] as [Spot, Spot][]) {
    k.box('brick', [u0 - 0.18, at(u0, v0) - 0.5, v0], [u1 + 0.18, at(u0, v0) + 0.55, v1], '#8f755a')
    const W2 = wall([u1, v1], [u0, v0])
    k.quad('railing', W2.at(W2.length, y + 0.55), W2.at(0, y + 0.55), W2.at(0, y + 1.65), W2.at(W2.length, y + 1.65), '#1f2023', [[W2.length, 0], [0, 0], [0, 1], [W2.length, 1]])
  }
  for (let i = 0; i < (whole ? 34 : 14); i++) {
    const [x, z] = [-40 + (i * 7.3) % 34, 11 - ((i * 5.7) % 30)]
    if (Math.abs(z) < 2.4) continue
    const [u, v] = f(x, z)
    const tall = 0.7 + (i % 4) * 0.16
    const g = framed([u, v], -CHURCH.turn + 90 + (i % 5) * 3)
    if (i % 5 === 0) block(k, 'ashlar', boxIn(g, -0.9, -0.45, 0.9, 0.45), y - 0.2, y + 0.75, '#a8a392')
    else block(k, 'ashlar', boxIn(g, -0.34, -0.06, 0.34, 0.06), y - 0.2, y + tall, i % 2 ? '#a39e8f' : '#8f8c80')
  }
  if (detail.shadows) railed(k, [f(-45, 20), f(-16, 21)], at, { every: 3.4, high: 0.9, rails: 2 })
}
