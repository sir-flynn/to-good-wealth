import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { BUNGALOWS, JETTY_Y as Y, jettyLine } from './plan'

const HALF = 0.034

/** The boardwalk on its piles, with a short branch to every bungalow and a lamp on every few posts. */
export function jetty(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const bays = high ? 30 : 16
  const edge = (t: number, side: number): Vector3 => {
    const [ax, az] = jettyLine(Math.max(0, t - 0.01))
    const [bx, bz] = jettyLine(Math.min(1, t + 0.01))
    const [x, z] = jettyLine(t)
    const length = Math.hypot(bx - ax, bz - az)
    return new Vector3(x - ((bz - az) / length) * side * HALF, Y, z + ((bx - ax) / length) * side * HALF)
  }
  for (let i = 0; i < bays; i++) {
    const [a, b] = [i / bays, (i + 1) / bays]
    wall(s, jettyLine(a), jettyLine(b), [Y - 0.012 - (i % 2) * 0.0008, Y - (i % 2) * 0.0008], HALF * 2, P.timberDeck)
    for (const side of [-1, 1]) {
      const post = edge(a, side)
      limb(s, new Vector3(post.x, 0.06, post.z), post.clone().setY(Y + 0.038), 0.005, 0.005, 4, P.timberDark)
      if (high) limb(s, post.clone().setY(Y + 0.036), edge(b, side).setY(Y + 0.036), 0.0022, 0.0022, 3, P.timberDark)
      if (i % 4 === 1 && side > 0) box(s, [post.x - 0.008, post.x + 0.008], [Y + 0.038, Y + 0.056], [post.z - 0.008, post.z + 0.008], P.bulb)
    }
  }
  // steps down on to the sand
  const [sx, sz] = jettyLine(0)
  const [nx, nz] = jettyLine(0.05)
  const length = Math.hypot(sx - nx, sz - nz)
  for (let i = 0; i < 3; i++) {
    const at = (reach: number): [number, number] => [sx + ((sx - nx) / length) * reach, sz + ((sz - nz) / length) * reach]
    wall(s, at(i * 0.026), at(i * 0.026 + 0.03), [Y - 0.034 - i * 0.022, Y - 0.022 - i * 0.022], HALF * 2, P.timberDeck)
  }
  for (const { x, z, joins } of BUNGALOWS) wall(s, jettyLine(joins), [x, z], [Y - 0.013, Y - 0.002], 0.05, P.timberDeck)
}
