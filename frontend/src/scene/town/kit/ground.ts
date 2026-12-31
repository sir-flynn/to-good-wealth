import { ShapeUtils, Vector2 } from 'three'
import type { Plan } from '../plans/plan'
import type { Bag } from './bag'
import type { Dice } from './dice'
import { K, ink, plain, tint, type Ink } from './inks'
import { clamp, inside, mix, noise, type Spot } from './sums'

type Rgb = readonly [number, number, number]
const between = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** The colour of open ground: greens that wander. The sand is kept beside them, and the drawing itself finds where one meets the other, so that a beach has a soft edge however large the squares of land are. */
export function grass(seed: number, low: Ink, high: Ink, sand: Ink) {
  const n = noise(seed)
  return { sand: sand.rgb, green: (x: number, z: number): Rgb => between(low.rgb, high.rgb, clamp(0.5 + 0.5 * n(x * 0.045, z * 0.045))) }
}

/** The part of a shape that lies in one square. */
function within(shape: readonly Spot[], x0: number, z0: number, size: number): Spot[] {
  let points = shape as Spot[]
  for (const [axis, keep, limit] of [[0, 1, x0], [0, -1, x0 + size], [1, 1, z0], [1, -1, z0 + size]] as const) {
    const cut: Spot[] = []
    for (let i = 0; i < points.length; i++) {
      const [a, b] = [points[i], points[(i + 1) % points.length]]
      const [p, q] = [(a[axis] - limit) * keep, (b[axis] - limit) * keep]
      if (p >= 0) cut.push(a)
      if (p > 0 !== q > 0 && p !== 0 && q !== 0) {
        const t = p / (p - q)
        cut.push([mix(a[0], b[0], t), mix(a[1], b[1], t)])
      }
    }
    points = cut
    if (points.length < 3) return []
  }
  return points
}

/** The land of a plan: hills in squares of `step` metres, cut to the shore, with quays, beaches and rocks along its edge. */
export function layLand(bag: Bag, plan: Plan, { step, colour, stone, rocks }: { step: number; colour: ReturnType<typeof grass>; stone: Ink; rocks: number }, r: Dice) {
  const slope = (x: number, z: number): readonly [number, number, number] => {
    const [a, b] = [plan.ground(x + 1, z) - plan.ground(x - 1, z), plan.ground(x, z + 1) - plan.ground(x, z - 1)]
    const long = Math.hypot(a, 2, b)
    return [-a / long, 2 / long, -b / long]
  }
  const rgb = (x: number, z: number, by = 1): Ink => {
    const [r, g, b] = colour.sand
    return { kind: K.ground, rgb: colour.green(x, z).map((v) => v * by) as unknown as Rgb, info: [r * by, g * by, b * by, 0] }
  }
  for (const { line, stone: built } of plan.shores) {
    const known = new Map<string, number>()
    const corner = (x: number, z: number) => {
      const key = `${x.toFixed(2)},${z.toFixed(2)}`
      let at = known.get(key)
      if (at === undefined) {
        const y = plan.ground(x, z)
        known.set(key, (at = bag.vertex([x, y, z], slope(x, z), [x, z], rgb(x, z))))
      }
      return at
    }
    let area = 0
    line.forEach(([x, z], i) => { const [u, v] = line[(i + 1) % line.length]; area += x * v - u * z })
    const round = area > 0 ? 1 : -1
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const [x, z] of line) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)]
    const crossed = new Set<string>()
    line.forEach(([x, z], i) => {
      const [u, v] = line[(i + 1) % line.length]
      const parts = Math.ceil(Math.hypot(u - x, v - z) / (step / 4)) + 1
      for (let k = 0; k <= parts; k++) for (const e of [-0.01, 0.01]) crossed.add(`${Math.floor((mix(x, u, k / parts) + e) / step)},${Math.floor((mix(z, v, k / parts) + e) / step)}`)
    })
    for (let j = Math.floor(z0 / step); j * step < z1; j++) {
      for (let i = Math.floor(x0 / step); i * step < x1; i++) {
        const [x, z] = [i * step, j * step]
        if (!crossed.has(`${i},${j}`)) {
          if (!inside(line, x + step / 2, z + step / 2)) continue
          const [a, b, c, d] = [corner(x, z), corner(x, z + step), corner(x + step, z + step), corner(x + step, z)]
          if ((i + j) % 2) bag.face(a, b, c, a, c, d)
          else bag.face(a, b, d, b, c, d)
          continue
        }
        const piece = within(line, x, z, step)
        if (piece.length < 3) continue
        const flat = piece.map(([u, v]) => new Vector2(u, -v))
        const turned = ShapeUtils.isClockWise(flat)
        if (turned) { flat.reverse(); piece.reverse() }
        for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) bag.face(corner(...piece[a]), corner(...piece[b]), corner(...piece[c]))
      }
    }

    // ---------- the edge
    const outward = line.map((_, i): Spot => {
      const [[ax, az], [bx, bz]] = [line[(i + line.length - 1) % line.length], line[(i + 1) % line.length]]
      const long = Math.hypot(bx - ax, bz - az) || 1
      return [((bz - az) / long) * round, (-(bx - ax) / long) * round]
    })
    const heights = line.map(([x, z]) => plan.ground(x, z))
    const coping = plain('#cfc0c4')
    let run = 0
    line.forEach((a, i) => {
      const k = (i + 1) % line.length
      const b = line[k]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const at = (n: number, out: number, y: number) => [line[n][0] + outward[n][0] * out, y, line[n][1] + outward[n][1] * out] as const
      const side = (o0: number, y0: (n: number) => number, o1: number, y1: (n: number) => number, by: Ink, uv?: readonly (readonly [number, number])[]) => {
        const [p, q, s, t] = [at(i, o0, y0(i)), at(k, o0, y0(k)), at(k, o1, y1(k)), at(i, o1, y1(i))]
        if (round < 0) bag.quad(p, q, s, t, by, uv)
        else bag.quad(q, p, t, s, by, uv && [uv[1], uv[0], uv[3], uv[2]])
      }
      if (built[i] && built[k]) {
        side(0, () => -1.4, 0, (n) => heights[n], stone, [[run, -1.4], [run + long, -1.4], [run + long, heights[k]], [run, heights[i]]])
        if (bag.shows(0.6)) {
          side(0.14, (n) => heights[n] - 0.2, 0.14, (n) => heights[n] + 0.16, coping)
          side(0.14, (n) => heights[n] + 0.16, -0.7, (n) => heights[n] + 0.16, coping)
          side(-0.7, (n) => heights[n] + 0.16, -0.7, (n) => heights[n] - 0.1, coping)
        }
      } else {
        // it draws in towards a quay, so that a beach never ends in a square corner
        const beside = (n: number) => built[(n + 1) % line.length] || built[(n + line.length - 1) % line.length]
        const reach = (n: number) => (built[n] ? 0.15 : beside(n) ? 0.6 : 1)
        // low ground runs down to a beach; high ground breaks off in ledges of rock
        const steep = Math.max(heights[i], heights[k]) > 1.25
        const uneven = (n: number, m: number) => (m && steep ? Math.sin(n * 2.3 + m * 4.1) * 0.55 : 0)
        const bank = steep ? [[0, 9], [0.7, 0.62], [1.5, 0.3], [2.9, 0.04], [5.2, -1.4]] : [[0, 9], [1.2, 0.4], [2.6, -0.12], [5.4, -1.4]]
        const cliff = ink(K.rock, '#9a8790')
        for (let m = 0; m < bank.length - 1; m++) {
          const spot = (n: number, [out, high]: number[]) => at(n, Math.max(0, out + uneven(n, bank.findIndex(([v]) => v === out))) * reach(n), Math.min(heights[n], steep && high < 1 && high > 0 ? Math.max(0.1, heights[n] * high * (1 + uneven(n, out) * 0.2)) : high))
          const [p, q, s, t] = [spot(i, bank[m + 1]), spot(k, bank[m + 1]), spot(k, bank[m]), spot(i, bank[m])]
          const by = steep ? tint(cliff, [1.05, 0.95, 0.85, 0.55][m]) : rgb(a[0], a[1], [1, 0.8, 0.5][m])
          if (round < 0) bag.quad(p, q, s, t, by)
          else bag.quad(q, p, t, s, by)
        }
        for (let s = 0; s < long; s += 2.2) {
          if (!r.chance(rocks)) continue
          const big = 0.35 + r() ** 2 * 1.5
          const t = s / long
          const out = r.between(-0.5, 2.6)
          bag.blob([mix(a[0], b[0], t) + outward[i][0] * out, big * 0.1, mix(a[1], b[1], t) + outward[i][1] * out], [big * r.between(0.9, 1.5), big * r.between(0.5, 0.9), big], ink(K.rock, '#8d7c86'), r, 0.24, big > 1 ? 1 : 0)
        }
      }
      run += long
    })
  }
}
