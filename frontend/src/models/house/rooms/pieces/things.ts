import { Vector3 } from 'three'
import type { Finish } from '../../../sculpt/finish'
import { leaf, limb } from '../../../sculpt/organic'
import { type Random, seeded } from '../../../sculpt/random'
import type { Sculptor } from '../../../sculpt/Sculptor'
import * as F from '../finishes'
import type { Setting } from '../setting'

/** A row of books standing on `y` from x0 to x1, with their backs at `z`. Some lean, some lie, and there are gaps. */
export function books(r: Setting, x0: number, x1: number, y: number, z: number, tallest: number, random: Random, colours: readonly Finish[] = F.spines): void {
  if (!r.soft) {
    // from afar a row of books is three or four blocks of colour
    const steps = Math.max(1, Math.round((x1 - x0) / 0.22))
    for (let i = 0; i < steps; i++) {
      if (random() < 0.12) continue
      const at = x0 + ((x1 - x0) * i) / steps
      r.box([at, at + (x1 - x0) / steps - 0.01], [y, y + tallest * (0.66 + random() * 0.3)], [z - 0.17, z], colours[Math.floor(random() * colours.length)], { shade: false, faces: 'tf' })
    }
    return
  }
  let x = x0
  while (x < x1 - 0.03) {
    const what = random()
    if (what < 0.05) {
      x += 0.06 + random() * 0.16
      continue
    }
    if (what < 0.1 && x + 0.26 < x1) {
      let up = y
      for (let i = 0; i < 2 + random() * 3; i++) {
        const thick = 0.022 + random() * 0.025
        const off = random() * 0.02
        r.box([x + off, x + 0.22 + off], [up, up + thick], [z - 0.17, z - random() * 0.02], F.shifted(colours[Math.floor(random() * colours.length)], random() * 0.4 - 0.2), { shade: false, bevel: 0, faces: 'tflr' })
        up += thick
      }
      x += 0.26
      continue
    }
    // a run of one series now and then, and otherwise all sorts
    const run = random() < 0.16 ? 3 + Math.floor(random() * 4) : 1
    const high = tallest * (0.6 + random() * 0.38)
    const wide = 0.018 + random() * 0.03
    const colour = colours[Math.floor(random() * colours.length)]
    for (let i = 0; i < run && x + wide < x1; i++) {
      const front = z - random() * 0.03
      r.box([x, x + wide - 0.002], [y, y + high], [front - 0.17, front], F.shifted(colour, random() * 0.3 - 0.15), { shade: false, bevel: 0, faces: 'tflr' })
      x += wide
    }
  }
}

/** Some books lying on a table, one on another. */
export function pile(r: Setting, [x, y, z]: readonly [number, number, number], count: number, random: Random, size = 0.24): number {
  let up = y
  for (let i = 0; i < count; i++) {
    const thick = 0.02 + random() * 0.025
    const [w, d] = [size * (0.8 + random() * 0.25), size * (1.05 + random() * 0.2)]
    r.inside(x + (random() - 0.5) * 0.02, up, z, () => {
      const colour = F.spines[Math.floor(random() * F.spines.length)]
      r.box([-w / 2, w / 2], [0, thick], [-d / 2, d / 2], colour, { shade: false, bevel: 0 })
      if (r.fine) r.box([-w / 2 + 0.006, w / 2 + 0.001], [0.004, thick - 0.004], [-d / 2 - 0.001, d / 2 + 0.001], F.paper, { shade: false, bevel: 0, faces: 'rfk' })
    }, random() * 0.6 - 0.3)
    up += thick
  }
  return up
}

export function bowl(r: Setting, at: readonly [number, number, number], radius: number, finish: Finish): void {
  r.turned(at, [[radius * 0.35, 0], [radius * 0.45, 0.01], [radius * 0.85, radius * 0.3], [radius, radius * 0.52], [radius * 0.93, radius * 0.52], [radius * 0.78, radius * 0.32], [0, radius * 0.12]], finish, 22)
}

export function vase(r: Setting, at: readonly [number, number, number], height: number, finish: Finish): void {
  const h = height
  r.turned(at, [[h * 0.16, 0], [h * 0.26, h * 0.15], [h * 0.3, h * 0.38], [h * 0.2, h * 0.68], [h * 0.09, h * 0.84], [h * 0.12, h], [h * 0.09, h * 0.98]], finish, 18)
}

export function mug(r: Setting, at: readonly [number, number, number], finish: Finish): void {
  r.turned(at, [[0.032, 0], [0.038, 0.01], [0.04, 0.09], [0.034, 0.088], [0.03, 0.02], [0, 0.02]], finish, 12)
}

/** Stems with leaves in pairs, for a vase or a pot. */
export function sprig(r: Setting, [x, y, z]: readonly [number, number, number], height: number, stems: number, random: Random, green: Finish = F.leafDeep): void {
  r.add((s) => {
    for (let i = 0; i < stems; i++) {
      const turn = i * 2.4 + random()
      const out = new Vector3(Math.cos(turn), 0, Math.sin(turn)).multiplyScalar(height * (0.18 + random() * 0.3))
      const root = new Vector3(x, y, z)
      const tip = root.clone().add(out).setY(y + height * (0.75 + random() * 0.3))
      const along = (t: number) => root.clone().lerp(tip, t).addScaledVector(out, -0.3 * t * (1 - t))
      limb(s, root, along(0.98), height * 0.007, height * 0.004, 3, F.smokedPlain)
      const pairs = r.soft ? 6 : 3
      for (let k = 1; k <= pairs; k++) for (const side of [-1, 1]) {
        const from = along(0.25 + (0.75 * k) / pairs)
        const to = from.clone().add(new Vector3(Math.cos(turn + side * 1.2), 0.45, Math.sin(turn + side * 1.2)).multiplyScalar(height * (0.16 - 0.05 * (k / pairs))))
        leaf(s, from, to, height * 0.085, green)
      }
    }
  })
}

/** One long leaf that rises, bends and falls: creased along its middle, widest a third of the way. */
function frond(s: Sculptor, root: Vector3, turn: number, { long, wide, rise }: { long: number; wide: number; rise: number }, steps: number, green: Finish): void {
  const out = new Vector3(Math.cos(turn), 0, Math.sin(turn))
  const side = new Vector3(-out.z, 0, out.x)
  const spine = (t: number) => root.clone().addScaledVector(out, long * (0.12 * t + 0.62 * t * t)).add(new Vector3(0, rise * (1.75 * t - 1.05 * t * t), 0))
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const half = wide * 0.5 * Math.sin(Math.PI * Math.min(1, 0.04 + t ** 1.25 * 0.96)) ** 1.15
    const ahead = spine(Math.min(1, t + 0.05)).sub(spine(Math.max(0, t - 0.05))).normalize()
    const up = side.clone().cross(ahead).normalize()
    if (up.y < 0) up.negate()
    const middle = spine(t)
    return [-1, 0, 1].map((k) => s.vertex(middle.clone().addScaledVector(side, k * half).addScaledVector(up, Math.abs(k) * half * 0.35), up.clone().addScaledVector(side, -k * 0.35).normalize(), green))
  })
  for (let i = 0; i < steps; i++) for (const k of [0, 1]) s.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k])
}

/** A tall plant with long leaves that arch outwards, in a pot. */
export function potted(r: Setting, height: number, pot: Finish, seed: number, leaves = 16): void {
  const random = seeded(seed)
  const wide = 0.12 + height * 0.05
  const rim = height * 0.24
  r.turned([0, 0, 0], [[wide * 0.72, 0], [wide, rim * 0.8], [wide * 1.04, rim], [wide * 0.92, rim], [wide * 0.9, rim * 0.9], [0, rim * 0.9]], pot, 20)
  r.shade([-wide * 0.8, wide * 0.8], [0, rim], [-wide * 0.8, wide * 0.8])
  r.add((s) => {
    const count = r.soft ? leaves : Math.ceil(leaves / 2)
    for (let i = 0; i < count; i++) {
      const inner = 1 - i / count // the youngest stand up in the middle
      const turn = i * 2.4 + random() * 0.4
      const root = new Vector3(Math.cos(turn) * wide * 0.3 * (1 - inner), rim * 0.9, Math.sin(turn) * wide * 0.3 * (1 - inner))
      frond(s, root, turn, { long: height * (0.28 + 0.34 * (1 - inner)), wide: height * 0.1, rise: height * (0.48 + 0.5 * inner) }, r.fine ? 7 : r.soft ? 5 : 3, F.shifted(F.leafDeep, random() * 0.5 - 0.05))
    }
  })
}

/** Curtains in folds from `top` down to the floor, hanging from x0 to x1. */
export function curtain(r: Setting, x0: number, x1: number, top: number, finish: Finish = F.curtain): void {
  const wide = Math.abs(x1 - x0)
  const folds = Math.max(2, Math.round(wide / 0.13))
  const steps = r.fine ? folds * 6 : r.soft ? folds * 4 : folds * 4
  r.cloth(steps, r.soft ? 5 : 2, (u, v) => {
    const wave = Math.sin(u * folds * Math.PI * 2)
    const gather = 0.65 + 0.35 * (1 - v)
    return new Vector3(x0 + (x1 - x0) * u, top * v + 0.01, wave * 0.055 * gather + Math.sin(u * 9 + v * 2) * 0.008)
  }, finish)
}

/** A rug with a border, lying from the middle. Its edge is a finger thick. */
export function rug(r: Setting, wide: number, deep: number, middle: Finish, border: Finish, cell = 0.3): void {
  const [w, d] = [wide / 2, deep / 2]
  r.box([-w, w], [0, 0.018], [-d, d], border, { faces: 'tlrf', cell, shade: false })
  const inner = (by: number, y: number, finish: Finish) => r.panel([-w + by, y, d - by], [wide - 2 * by, 0, 0], [0, 0, -deep + 2 * by], finish, cell)
  inner(0.13, 0.021, middle)
  if (!r.soft) return
  inner(0.2, 0.023, border)
  inner(0.225, 0.025, middle)
}

/** A frame with its picture inside a pale mount, hung on a wall behind it. `paint` draws in metres from the middle. */
export function framed(r: Setting, wide: number, high: number, paint: () => void, wood: Finish = F.bronze): void {
  const [w, h] = [wide / 2, high / 2]
  if (r.fine) {
    for (const x of [-w, w - 0.03]) r.box([x, x + 0.03], [-h, h], [0, 0.045], wood, { shade: false, bevel: 0.004 })
    for (const y of [-h, h - 0.03]) r.box([-w + 0.03, w - 0.03], [y, y + 0.03], [0, 0.045], wood, { shade: false, bevel: 0.004 })
  } else r.box([-w, w], [-h, h], [0, 0.03], wood, { shade: false })
  r.panel([-w + 0.03, -h + 0.03, 0.032], [wide - 0.06, 0, 0], [0, high - 0.06, 0], F.ivory, 0.4)
  r.inside(0, 0, 0.034, paint)
}
