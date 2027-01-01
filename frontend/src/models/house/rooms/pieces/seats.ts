import { Vector3 } from 'three'
import type { Finish } from '../../../sculpt/finish'
import * as F from '../finishes'
import type { Setting } from '../setting'

/** A deep sofa that turns a corner. Its back is along -z, `width` wide, and one arm comes forward on the left. */
export function cornerSofa(r: Setting, width: number, reach: number, cloth: Finish): void {
  const [half, deep] = [width / 2, 0.98]
  const soft = { bevel: 0.045 }
  r.box([-half, half], [0.07, 0.24], [0, deep], cloth, soft)
  r.box([-half, -half + deep], [0.07, 0.24], [deep, reach], cloth, soft)
  r.box([-half, half], [0.07, 0.72], [-0.02, 0.2], cloth, soft)
  r.box([-half - 0.02, -half + 0.2], [0.07, 0.72], [0.1, reach], cloth, soft)
  r.box([half - 0.2, half + 0.02], [0.07, 0.56], [0.02, deep], cloth, soft)
  const seats = 2
  const [from, wide] = [-half + deep, (width - deep - 0.2) / seats]
  for (let i = 0; i < seats; i++) r.box([from + i * wide + 0.01, from + (i + 1) * wide - 0.01], [0.24, 0.43], [0.2, deep + 0.03], F.auberginePale, { bevel: 0.05 })
  r.box([-half + 0.2, from - 0.01], [0.24, 0.43], [0.2, deep - 0.01], F.auberginePale, { bevel: 0.05 })
  r.box([-half + 0.2, from], [0.24, 0.43], [deep + 0.01, reach + 0.02], F.auberginePale, { bevel: 0.05 })
  if (!r.soft) return
  for (let i = 0; i < seats; i++) r.cushion([from + (i + 0.5) * wide, 0.63, 0.32], [wide * 0.94, 0.24, 0.46], cloth, { pitch: 1.25 })
  r.cushion([-half + 0.34, 0.63, 0.62], [0.72, 0.24, 0.46], cloth, { yaw: Math.PI / 2, pitch: 1.25 })
  r.cushion([half - 0.42, 0.63, 0.52], [0.46, 0.16, 0.44], F.ochre, { pitch: 1.1, yaw: -0.35 })
  r.cushion([half - 0.78, 0.61, 0.56], [0.42, 0.15, 0.4], F.ivory, { pitch: 1.05, yaw: 0.12 })
  r.cushion([-half + 0.5, 0.62, 0.46], [0.5, 0.17, 0.46], F.clay, { pitch: 1.1, yaw: 0.7 })
  r.cushion([-half + 0.52, 0.62, 1.32], [0.44, 0.15, 0.44], F.ivory, { yaw: Math.PI / 2 - 0.15, pitch: 1.1 })
  throwOver(r, [-half + 0.56, 0.44, reach - 0.36], 0.5, 0.62, F.ochre)
}

/** A blanket thrown over an edge that lies at `z`: it lies on top, and hangs down in front. */
export function throwOver(r: Setting, [x, y, z]: readonly [number, number, number], width: number, length: number, cloth: Finish, over = 0.4): void {
  r.cloth(10, 12, (u, v) => {
    const along = v * length
    const fold = Math.sin(u * 17 + v * 2) * 0.008 + Math.sin(u * 7) * 0.006
    const hangs = Math.max(0, along - over)
    const bend = Math.min(1, hangs / 0.05)
    return new Vector3(x + (u - 0.5) * width * (1 - 0.08 * v) + 0.03 * v, y + 0.012 + fold * (1 - bend) - Math.max(0, hangs - 0.02), z - 0.02 + Math.min(along, over + 0.03) + bend * (0.012 + fold * 1.6))
  }, cloth, true)
}

/** A round-backed chair on a low foot, unlike the sofa in every way. It faces +z. */
export function tubChair(r: Setting, cloth: Finish): void {
  r.drum([0, 0, 0], 0.24, 0.24, 0.05, F.smokedPlain, 18)
  r.turned([0, 0.05, 0], [[0, 0], [0.36, 0], [0.4, 0.04], [0.41, 0.24], [0.36, 0.33], [0.2, 0.36], [0, 0.36]], cloth, 22)
  r.shade([-0.3, 0.3], [0.05, 0.4], [-0.3, 0.3])
  // the back goes round like a held hand, lower towards the front
  const turn = (u: number) => Math.PI * (0.5 + 0.72 * (u * 2 - 1))
  const skin = (radius: number) => (u: number, v: number) => {
    const angle = turn(u)
    const high = 0.72 - 0.2 * Math.abs(u * 2 - 1) ** 2.4
    const lean = 1 + 0.05 * v
    return new Vector3(Math.cos(angle) * radius * lean, 0.12 + (high - 0.12) * v, -Math.sin(angle) * radius * lean)
  }
  r.cloth(16, 4, skin(0.45), cloth)
  r.cloth(16, 4, (u, v) => skin(0.35)(1 - u, v), cloth)
  r.cloth(16, 2, (u, v) => {
    const [a, b] = [skin(0.45)(u, 1), skin(0.35)(u, 1)]
    return a.lerp(b, v).add(new Vector3(0, Math.sin(v * Math.PI) * 0.04, 0))
  }, cloth)
  for (const end of [0, 1]) r.cloth(3, 3, (u, v) => {
    const s = end ? 1 - u : u
    return skin(0.35)(end, v).lerp(skin(0.45)(end, v), s).add(new Vector3(0, 0, Math.sin(u * Math.PI) * 0.03))
  }, cloth)
}

/** A slim dining chair with a curved back rail, facing +z. */
export function diningChair(r: Setting, wood: Finish, seat: Finish): void {
  const legs = r.soft ? 0.017 : 0.024
  for (const x of [-0.2, 0.2]) {
    r.rod([x, 0, 0.19], [x * 0.92, 0.44, 0.17], legs, wood)
    r.rod([x, 0, -0.23], [x * 0.95, 0.76, -0.21], legs, wood)
  }
  r.box([-0.22, 0.22], [0.42, 0.47], [-0.2, 0.22], seat, { bevel: 0.02 })
  r.box([-0.21, 0.21], [0.39, 0.42], [-0.19, 0.2], wood, { bevel: 0, shade: false, faces: 'lrfk' })
  if (!r.soft) return r.box([-0.21, 0.21], [0.6, 0.78], [-0.235, -0.2], wood)
  r.cloth(8, 2, (u, v) => new Vector3((u - 0.5) * 0.46, 0.62 + v * 0.17, -0.27 + 0.3 * (u - 0.5) ** 2 + 0.012), wood)
  r.cloth(8, 2, (u, v) => new Vector3((0.5 - u) * 0.46, 0.62 + v * 0.17, -0.285 + 0.3 * (u - 0.5) ** 2), wood)
  r.cloth(8, 1, (u, v) => new Vector3((u - 0.5) * 0.46, 0.79, -0.258 - v * 0.027 + 0.3 * (u - 0.5) ** 2), wood)
}

/** The chair that does not match: painted, with a ladder back, from the first flat. */
export function paintedChair(r: Setting): void {
  for (const x of [-0.19, 0.19]) {
    r.box([x - 0.02, x + 0.02], [0, 0.45], [0.15, 0.19], F.clay)
    r.box([x - 0.02, x + 0.02], [0, 0.98], [-0.2, -0.16], F.clay)
  }
  r.box([-0.21, 0.21], [0.43, 0.47], [-0.2, 0.21], F.clay)
  for (const y of [0.58, 0.72, 0.87]) r.box([-0.18, 0.18], [y, y + 0.06], [-0.19, -0.17], F.clay)
}

/** A stool for the island. */
export function stool(r: Setting): void {
  r.drum([0, 0, 0], 0.19, 0.19, 0.015, F.bronze, 18)
  r.rod([0, 0, 0], [0, 0.62, 0], 0.022, F.bronze)
  r.turned([0, 0.62, 0], [[0, 0], [0.16, 0], [0.2, 0.03], [0.2, 0.07], [0.15, 0.09], [0, 0.085]], F.leather, 18)
  if (r.soft) r.cloth(10, 2, (u, v) => {
    const angle = Math.PI * (0.15 + 0.7 * u)
    return new Vector3(Math.cos(angle) * 0.2, 0.72 + v * 0.14, -Math.sin(angle) * (0.19 + 0.03 * v))
  }, F.leather)
  if (r.fine) for (let i = 0; i < 12; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 12) * Math.PI * 2)
    r.rod([Math.cos(a) * 0.15, 0.24, Math.sin(a) * 0.15], [Math.cos(b) * 0.15, 0.24, Math.sin(b) * 0.15], 0.009, F.bronze, 4)
  }
  r.shade([-0.17, 0.17], [0.62, 0.7], [-0.17, 0.17])
}
