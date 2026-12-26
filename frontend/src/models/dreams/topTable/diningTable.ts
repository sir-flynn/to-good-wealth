import { Matrix4, Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'

export const TABLE_Z = 0.6
const HALF = 1.02
const DEEP = 0.115
const TOP = 0.255
const chairWood = finish('#c4a37f', 0.5)
const china = finish('#efe6ec', 0.3)
const blooms = [finish('#a56678', 0.85), finish('#c79aa4', 0.85), finish('#8b7ba8', 0.85)]
const silver = finish('#cfc3d2', 0.2, { metalness: 0.7 })

/** A slim ballroom chair facing the table. The one at the head has arms and a taller back. */
function chair(s: Sculptor, x: number, z: number, turn: number, head: boolean, high: boolean): void {
  const put = placer(s, 0, new Matrix4().makeRotationY(turn).setPosition(x, 0.1, z))
  const w = head ? 0.052 : 0.042
  const back = head ? 0.27 : 0.205
  put([-w, w], [0.09, 0.1], [-0.042, 0.042], chairWood)
  put([-w + 0.005, w - 0.005], [0.1, 0.112], [-0.034, 0.038], head ? P.upholstery : P.linen)
  for (const sx of [-1, 1]) {
    put([sx * w - 0.005, sx * w + 0.005], [0, back], [-0.046, -0.036], chairWood)
    put([sx * w - 0.005, sx * w + 0.005], [0, 0.09], [0.034, 0.044], chairWood)
    if (head) {
      put([sx * w - 0.006, sx * w + 0.006], [0.15, 0.16], [-0.04, 0.04], chairWood)
      put([sx * w - 0.004, sx * w + 0.004], [0.1, 0.15], [0.03, 0.038], chairWood)
    }
  }
  put([-w, w], [back - 0.016, back], [-0.047, -0.035], chairWood)
  if (head) put([-w + 0.008, w - 0.008], [0.13, back - 0.022], [-0.045, -0.037], P.upholstery)
  else if (high) for (const bar of [-0.02, 0, 0.02]) put([bar - 0.003, bar + 0.003], [0.112, back - 0.016], [-0.044, -0.038], chairWood)
}

/** Everything one guest needs, laid for someone sitting on the side `towards` points at. */
function setting(s: Sculptor, x: number, z: number, towards: number, high: boolean): void {
  const sides = high ? 8 : 6
  const at = new Vector3(x, TOP, z)
  turned(s, high ? [[0.031, 0], [0.033, 0.004], [0.02, 0.004], [0.001, 0.003]] : [[0.033, 0], [0.001, 0.004]], at, sides, china)
  if (!high) return
  turned(s, [[0.018, 0.004], [0.02, 0.007], [0.001, 0.006]], at, sides, P.linen)
  // a water glass
  turned(s, [[0.009, 0], [0.002, 0.003], [0.002, 0.014], [0.01, 0.022], [0.009, 0.036]], new Vector3(x + 0.034, TOP, z - towards * 0.034), 6, silver)
  const put = placer(s, 0)
  for (const dx of [-0.041, 0.041]) put([x + dx - 0.002, x + dx + 0.002], [TOP, TOP + 0.003], [z - 0.02, z + 0.02], silver)
}

/** Twelve places: ten friends, you, and the president at the head with the salt just out of reach. */
export function diningTable(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.006 : 0)
  put([-HALF, HALF], [TOP - 0.012, TOP], [TABLE_Z - DEEP, TABLE_Z + DEEP], P.linen)
  put([-HALF + 0.004, HALF - 0.004], [TOP - 0.075, TOP - 0.01], [TABLE_Z - DEEP + 0.004, TABLE_Z + DEEP - 0.004], P.linen, { bevel: 0 })
  put([-HALF + 0.06, HALF - 0.06], [TOP, TOP + 0.002], [TABLE_Z - 0.03, TABLE_Z + 0.03], P.upholstery, { bevel: 0 })
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    const x = -0.9 + i * 0.45
    put([x - 0.012, x + 0.012], [0.1, TOP - 0.07], [TABLE_Z + side * 0.08 - 0.012, TABLE_Z + side * 0.08 + 0.012], chairWood, { bevel: 0 })
  }

  for (let i = 0; i < 5; i++) {
    const x = -0.8 + i * 0.4
    for (const side of [-1, 1]) {
      chair(s, x, TABLE_Z + side * 0.16, side > 0 ? Math.PI : 0, false, high)
      setting(s, x, TABLE_Z + side * 0.07, side, high)
    }
  }
  chair(s, -HALF - 0.055, TABLE_Z, Math.PI / 2, true, high)
  chair(s, HALF + 0.05, TABLE_Z, -Math.PI / 2, false, high)
  setting(s, -HALF + 0.05, TABLE_Z, 1, high)
  setting(s, HALF - 0.05, TABLE_Z, 1, high)

  // flowers and candles down the middle
  for (let i = 0; i < 6; i++) {
    const x = -0.8 + i * 0.32
    turned(s, [[0.014, 0], [0.02, 0.018], [0.015, 0.026]], new Vector3(x, TOP, TABLE_Z), 7, silver)
    const heads = high ? 7 : 2
    for (let k = 0; k < heads; k++) {
      const a = k * 2.4
      const r = k === 0 ? 0 : 0.017
      turned(s, [[0.001, -0.01], [0.012, 0], [0.008, 0.009], [0.001, 0.011]], new Vector3(x + Math.sin(a) * r, TOP + 0.04 - r * 0.4, TABLE_Z + Math.cos(a) * r), high ? 5 : 4, blooms[(k + i) % 3])
    }
    if (i === 5) continue
    for (const dx of [0.12, 0.2]) {
      const foot = new Vector3(x + dx, TOP, TABLE_Z)
      if (high) turned(s, [[0.011, 0], [0.004, 0.005], [0.004, 0.03], [0.008, 0.034]], foot, 6, silver)
      limb(s, foot.clone().setY(high ? TOP + 0.034 : TOP), foot.clone().setY(TOP + 0.085), 0.004, 0.004, 5, P.linen)
      turned(s, [[0.001, 0], [0.0045, 0.006], [0.001, 0.018]], foot.clone().setY(TOP + 0.086), 5, P.bulb)
    }
  }
  // the salt, in its silver cellar
  turned(s, [[0.012, 0], [0.008, 0.006], [0.013, 0.014], [0.012, 0.026], [0.006, 0.034], [0.001, 0.036]], new Vector3(-0.89, TOP, TABLE_Z + 0.04), high ? 8 : 6, silver)
}
