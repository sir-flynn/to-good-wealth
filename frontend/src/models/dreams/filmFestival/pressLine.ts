import { Matrix4, Vector3 } from 'three'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import { black, carpetEdge, render, steel } from './finishes'
import { CARPET } from './stairPlan'

/** A stills camera on a tripod, pointed at the carpet; its flash catches the light. */
function camera(s: Sculptor, x: number, z: number, height: number, turn: number, high: boolean): void {
  const at = new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z)
  const top = new Vector3(0, height, 0)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5
    limb(s, new Vector3(Math.sin(a) * 0.045, 0, Math.cos(a) * 0.045).applyMatrix4(at), top.clone().applyMatrix4(at), 0.003, 0.004, 4, black)
  }
  const put = placer(s, 0, at)
  put([-0.02, 0.02], [height, height + 0.028], [-0.014, 0.012], black)
  put([-0.01, 0.01], [height + 0.028, height + 0.045], [-0.008, 0.008], black)
  put([-0.0085, 0.0085], [height + 0.03, height + 0.043], [0.008, 0.01], P.bulb)
  const lens = [new Vector3(0, height + 0.013, 0.01), new Vector3(0, height + 0.013, 0.05)].map((p) => p.applyMatrix4(at))
  limb(s, lens[0], lens[1], 0.009, 0.012, high ? 8 : 5, render)
}

/** Short steps for the photographers at the back. */
function stepladder(s: Sculptor, x: number, z: number, turn: number): void {
  const put = placer(s, 0, new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z))
  for (let i = 0; i < 3; i++) put([-0.032, 0.032], [0.04 + i * 0.04, 0.047 + i * 0.04], [-0.035 + i * 0.012, -0.012 + i * 0.012], steel)
  for (const side of [-0.034, 0.03]) {
    put([side, side + 0.004], [0, 0.13], [-0.03, -0.024], steel)
    put([side, side + 0.004], [0, 0.13], [0.014, 0.02], steel)
  }
}

/** Ropes along the forecourt carpet with cameras packed behind them, and one microphone waiting in the middle. */
export function pressLine(s: Sculptor, high: boolean): void {
  const random = seeded(3)
  const posts = [0.84, 1.05, 1.26]
  for (const [side, x] of [[-1, CARPET.left - 0.05], [1, CARPET.right + 0.05]]) {
    for (const z of posts) turned(s, [[0.018, 0], [0.016, 0.006], [0.004, 0.01], [0.004, 0.105], [0.008, 0.112], [0.001, 0.12]], new Vector3(x, 0.1, z), high ? 8 : 5, P.sandstone)
    const pieces = high ? 6 : 3
    for (const z of posts.slice(0, -1)) {
      const rope = (t: number) => new Vector3(x, 0.2 - 0.12 * t * (1 - t), z + t * 0.21)
      for (let i = 0; i < pieces; i++) limb(s, rope(i / pieces), rope((i + 1) / pieces), 0.005, 0.005, 5, carpetEdge)
    }
    const rows = high ? 5 : 3
    for (let i = 0; i < rows; i++) {
      const z = 0.86 + (i * 0.42) / (rows - 1)
      camera(s, x + side * (0.075 + random() * 0.02), z, 0.12 + random() * 0.03, -side * (Math.PI / 2 - 0.35 + random() * 0.5), high)
      if (i < rows - 1) camera(s, x + side * (0.17 + random() * 0.02), z + 0.05, 0.19 + random() * 0.03, -side * (Math.PI / 2 - 0.3 + random() * 0.4), high)
    }
    if (high) for (const z of [0.93, 1.14]) stepladder(s, x + side * 0.25, z, (side * Math.PI) / 2)
  }

  const mark = new Vector3(0.32, 0.105, 0.98)
  turned(s, [[0.024, 0], [0.022, 0.005], [0.003, 0.008], [0.003, 0.15]], mark, high ? 10 : 6, black)
  turned(s, [[0.004, 0.148], [0.009, 0.156], [0.01, 0.17], [0.001, 0.178]], mark, high ? 8 : 5, steel)
}
