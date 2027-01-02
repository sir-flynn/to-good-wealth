import { Color, Vector3 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import type { Stand } from '../../kit/parts'
import { NATURE, type Kind } from '../../kit/plants/kinds'
import { chance, type Random } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { smooth } from '../../kit/noise'
import { ARRIVAL, beach, edge, go, HUTS, onBeach, OUT, PALMS } from './measures'
import { ball, fallen, type Fine, Growth, leant, lily, palm, pandanus } from './palms'
import { joined, mix, rgb, sheet } from './sheet'

const RAD = Math.PI / 180
const [SAND, LITTER] = ['#ebe0ca', '#8d7c5b'].map(rgb)
/** Where the sand ends and the wood begins. */
const wood = (along: number) => -13.5 + 2.4 * Math.sin(along / 17 + 2) + 1.6 * Math.sin(along / 7)

/** The sand itself, a close net over the ground from under the water to under the trees. */
export function strand({ to, at, whole }: Work) {
  const [across, up] = whole ? [170, 24] : [90, 12]
  to.add(sheet(across, up, (s, t) => {
    const along = 200 - 400 * (0.5 + 0.5 * ((2 * s - 1) * 0.5 + (2 * s - 1) ** 3 * 0.5))
    const out = -24 + (edge(along) + 7 + 24) * t
    const [u, v] = beach(out, along)
    return { p: [u, at(u, v) + 0.1 * smooth(0, 0.06, t) - 0.04, v], colour: mix(SAND, LITTER, smooth(1.5, -4, out - wood(along)) * 0.9) }
  }), { name: 'strand', frame: 'building', finish: 'sandy', receives: true })
}

/** How far it is from everywhere on the water to the nearest land, for the depth of the lagoon: by a count over a grid, there and back. */
function shores(at: Work['at'], sea: number) {
  const [N, STEP] = [170, 14]
  const far = new Float32Array(N * N).fill(1e6)
  const place = (i: number) => (i - N / 2) * STEP
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (at(place(i), place(j)) > sea) far[j * N + i] = 0
  const relax = (i: number, j: number, steps: readonly (readonly [number, number])[]) => {
    for (const [a, b] of steps) {
      const [x, y] = [i + a, j + b]
      if (x >= 0 && y >= 0 && x < N && y < N) far[j * N + i] = Math.min(far[j * N + i], far[y * N + x] + STEP * Math.hypot(a, b))
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) relax(i, j, [[-1, 0], [0, -1], [-1, -1], [1, -1]])
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) relax(i, j, [[1, 0], [0, 1], [1, 1], [-1, 1]])
  return (u: number, v: number) => {
    const [x, y] = [u, v].map((value) => value / STEP + N / 2)
    const [i, j] = [x, y].map((value) => Math.min(N - 2, Math.max(0, Math.floor(value))))
    const [a, b] = [Math.min(1, Math.max(0, x - i)), Math.min(1, Math.max(0, y - j))]
    const row = (n: number) => far[n * N + i] * (1 - a) + far[n * N + i + 1] * a
    return row(j) * (1 - b) + row(j + 1) * b - STEP / 2 + Math.hypot(Math.max(0, Math.abs(u) - place(N - 1)), Math.max(0, Math.abs(v) - place(N - 1)))
  }
}

/** The clear water over the sheet that every sea has. */
export function water({ to, at, whole, detail }: Work, sea: number) {
  const [round, rings] = whole ? [72, 48] : [44, 30]
  const far = shores(at, sea)
  const position: number[] = []
  const index: number[] = []
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= round; i++) {
    const [r, a] = [j ? 9 * (1000 ** (1 / (rings - 1))) ** (j - 1) : 0, i / round * 360]
    const [u, v] = go([-10, 0], a, r)
    position.push(u, sea + 0.06, v)
    const n = j * (round + 1) + i
    if (j < rings && i < round) index.push(n, n + round + 2, n + round + 1, n, n + 1, n + round + 2)
  }
  const count = position.length / 3
  const inland = Array.from({ length: count }, (_, i) => {
    const [u, v] = [position[i * 3], position[i * 3 + 2]]
    const [out, along] = onBeach(u, v)
    return far(u, v) < -6 && (Math.abs(along) > 130 || out < edge(along) - 9)
  })
  const wet = Array.from({ length: index.length / 3 }, (_, i) => index.slice(i * 3, i * 3 + 3)).filter((three) => !three.every((i) => inland[i])) // nothing under the sand
  to.add(shapeOf({
    position: values(position, 3), normal: values(Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3),
    far: values(Array.from({ length: count }, (_, i) => far(position[i * 3], position[i * 3 + 2])), 1),
  }, wet.flat()), { name: 'lagoon', frame: 'building', finish: detail.mirror ? 'shoalMirrored' : 'shoal', receives: true })
}

/** A flat sheet that looks from far off at whoever stands on the beach, for a cloud or the sun. */
function veil({ to }: Work, bearing: number, far: number, y: number, wide: number, high: number, name: string, finish: string) {
  const [u, v] = go([0, 0], bearing, far)
  const [p, q] = [Math.cos(bearing * RAD), Math.sin(bearing * RAD)]
  const [position, across]: number[][] = [[], []]
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    position.push(u + p * a * wide / 2, y + b * high / 2, v + q * a * wide / 2)
    across.push(a, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name, frame: 'building', finish })
}
export function sky(work: Work, sea: number) {
  veil(work, 295.9, 12000, sea + Math.tan(7 * RAD) * 12000, 9000, 9000, 'setting sun', 'setting')
  veil(work, OUT - 1.4, 3420, sea + 742, 900, 250, 'cloud on the peak', 'cloud')
  veil(work, OUT + 9, 5200, sea + 640, 1700, 260, 'cloud behind', 'cloud')
}

/** A turn that has something's own x point from one spot to another. */
const towards = ([a, b]: Spot, [c, d]: Spot) => Math.atan2(b - d, c - a)
const LEANS = [[11, 2.2], [23, 4.4], [37, 6.2]] as const

/** The palms of the beach, each leaning to the light over the water, and the wood behind them. */
export function trees({ to, at, plant, whole, detail }: Work) {
  const random = chance(1767)
  const stands = new Map<string, Stand[]>()
  const put = (shape: string, make: () => ReturnType<typeof palm>, [u, v]: Spot, size: number, turn: number) => {
    to.shape(shape, make)
    const light = 0.84 + random() * 0.3
    stands.set(shape, [...(stands.get(shape) ?? []), { at: [u, at(u, v) - 0.05, v], turn, size, colour: new Color(light, light * (0.95 + random() * 0.1), light * (0.9 + random() * 0.15)) }])
  }
  const coconut = (spot: Spot, high: number, kind: number, fine: Fine, sway = (random() - 0.5) * 60) => {
    const [seed, lean] = LEANS[kind]
    put(`palm ${kind} ${fine}`, () => palm(seed, lean, fine), spot, high / 12, towards(spot, go(spot, OUT + sway, 10)))
  }
  const [near, usual, back]: Fine[] = whole ? [2, 1, 0] : [1, 0, 0]
  coconut(PALMS[0], 11.4, 1, whole ? 2 : 1, 24)
  coconut(PALMS[1], 13, 0, whole ? 2 : 1, -16)
  coconut(beach(-1.5, 31.5), 14.6, 1, near, -4)
  coconut(beach(5.6, 37), 10, 2, near, 12)
  coconut(beach(-5, 41), 12.6, 0, usual)
  coconut(beach(-3.5, -9), 12.4, 1, near, 14)
  coconut(beach(1.5, -21), 11.2, 2, near, 8)
  coconut(beach(-6, -17), 15, 0, usual)
  const taken: Spot[] = []
  const free = (out: number, along: number, apart: number) => {
    const [o, a] = [out - ARRIVAL[0], along - ARRIVAL[1]] // where somebody arrives
    if (Math.hypot(o, a) < 8 || (o > -3 && Math.abs(a) < 6 + o * 0.9) || (Math.abs(along) < 3.5 && out > -40) || taken.some(([b, c]) => Math.hypot(b - out, c - along) < apart)) return false
    taken.push([out, along])
    return true
  }
  // along the edge of the sand, and then the wood, thinner the further it is
  const most = whole ? 44 : detail.shadows ? 26 : 18
  for (let i = 0, n = 0; i < 900 && n < most; i++) {
    const along = (random() - 0.5) * 350
    const out = wood(along) + 9 - random() ** 1.6 * 22
    if (Math.abs(along - 18) < 24 && out > -14) continue
    if (!free(out, along, 5)) continue
    n++
    coconut(beach(out, along), 9 + random() * 7, Math.floor(random() * 3), Math.abs(along - 10) < 60 ? usual : back)
  }
  for (let i = 0, n = 0; i < 900 && n < most * (whole ? 2.2 : detail.shadows ? 1.3 : 0.75); i++) {
    const [out, along] = [wood(0) - 6 - random() * 130, (random() - 0.5) * 360]
    if (!free(out, along, 6)) continue
    n++
    coconut(beach(out, along), 10 + random() * 7, Math.floor(random() * 3), back, random() * 360)
  }
  const pines = whole ? 24 : detail.shadows ? 14 : 6
  for (let i = 0, n = 0; i < 600 && n < pines; i++) {
    const along = (random() - 0.5) * 300
    const out = wood(along) + 1 - random() * 14
    if (!free(out, along, 4)) continue
    n++
    const kind = Math.floor(random() * 2)
    put(`pandanus ${kind} ${usual}`, () => pandanus(50 + kind, usual), beach(out, along), 0.75 + random() * 0.5, random() * 6.3)
  }
  for (let i = 0; i < (whole ? 150 : 60); i++) {
    const along = (random() - 0.5) * 220
    const out = wood(along) + 1.5 - random() * 5
    if (Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) < 3.4) continue
    const kind = Math.floor(random() * 2)
    put(`lily ${kind} ${usual}`, () => lily(60 + kind, usual), beach(out, along), 0.6 + random() * 0.7, random() * 6.3)
  }
  for (const [out, along, kind] of [[2.4, 34.5, 0], [-9.5, 8.5, 1], [7.4, -14, 0], [-7, -6.6, 1], [-4, 44, 0]] as const) put(`fallen ${kind} ${near}`, () => fallen(80 + kind, near), beach(out, along), 1, random() * 6.3)
  for (const [shape, list] of stands) to.crowd(shape, list, { name: `grove ${shape}`, frame: 'building', finish: 'frond', casts: true, receives: true })

  // leafy shrubs in a bank where the sand ends, sea trumpets over them, and ironwood behind
  type Tree = { at: Spot; high: number; wide: number; tint: Color }
  const kinds = new Map<`${Kind} ${0 | 1 | 2}`, Tree[]>()
  const grow = (kind: Kind, ring: 0 | 1 | 2, out: number, along: number, high: number, [r, g, b]: readonly number[], wide = 1) => {
    const light = 0.85 + random() * 0.3
    const key = `${kind} ${ring}` as const
    kinds.set(key, [...(kinds.get(key) ?? []), { at: beach(out, along), high, wide: high * NATURE[kind].wide * wide * (0.9 + random() * 0.25), tint: new Color(r * light, g * light, b * light) }])
  }
  for (let along = -185; along < 185; along += (whole ? 1.8 : 2.8) + random() * 2.6) {
    if (Math.abs(along) < 2.6) continue
    const here = Math.abs(along - 10) < 60
    for (let n = 0; n < (whole && here ? 3 : 2); n++) {
      const out = wood(along) + 1 - n * 2.2 - random() * 3.4
      if (Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) > 4.2) grow('bush', Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) < 16 ? 2 : 1, out, along + random(), (0.8 + n * 0.5 + random() * 0.6) * (whole ? 1 : 1.3), [0.95, 1.2, 0.75], 1.25)
    }
  }
  for (let i = 0; i < (whole ? 74 : 36); i++) {
    const along = (random() - 0.5) * 350
    const out = wood(along) - 5 - random() * 16
    if (Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) > 9) grow('magnolia', Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) < 24 ? 2 : 1, out, along, 3.4 + random() * 2.6, [1.35, 1.45, 1.15], 1.4)
  }
  // a low roof of leaves over the rest of the strip, for whoever looks down on it
  for (let i = 0; i < (whole ? 450 : detail.shadows ? 400 : 90); i++) {
    const along = (random() - 0.5) * 380
    const out = -25 - random() ** 1.1 * 170
    grow('broad', 0, out, along, 3.6 + random() * 4.5, i % 3 ? [1.15, 1.4, 0.95] : [1.5, 1.6, 0.9], 1.7)
  }
  const roofs: Stand[][] = [[], []] // and the undergrowth between them
  for (let i = 0; i < (whole ? 270 : detail.shadows ? 240 : 74); i++) {
    const [u, v] = beach(-25 - random() ** 1.15 * 175, (random() - 0.5) * 380)
    const light = 0.5 + random() * 0.45
    const wide = 2.6 + random() * 3
    roofs[i % 2].push({ at: [u, at(u, v) - 0.3, v], turn: random() * 6.3, size: [wide, 1.1 + random() * 1.5, wide], colour: new Color(light * (0.9 + random() * 0.35), light, light * 0.9) })
  }
  const [around, tall] = detail.shadows ? [7, 3] : [6, 2]
  roofs.forEach((stands, n) => to.crowd(to.shape(`low crown ${n}`, () => sheet(around, tall, (s, t) => {
    const a = s * Math.PI * 2
    const rough = 1 + 0.3 * Math.sin(Math.round((s % 1) * around) * 2.7 + t * 9 + n * 2)
    const r = Math.cos(t * Math.PI / 2) ** 0.85 * rough
    return { p: [Math.sin(a) * r, Math.sin(t * Math.PI / 2) * (0.9 + 0.18 * Math.sin(Math.round((s % 1) * around) * 4.1 + n)), Math.cos(a) * r], colour: mix(rgb('#33491f'), rgb('#7d9747'), t), metres: [s * 15, t * 6 + 0.5] }
  })), stands, { name: `grove low crowns ${n}`, frame: 'building', finish: 'hedge', casts: true, receives: true, wood: true }))
  for (let i = 0; i < (whole ? 46 : 24); i++) {
    const along = (random() - 0.5) * 350
    grow('birch', 1, wood(along) - 15 - random() * 70, along, 9 + random() * 5, [0.5, 0.72, 0.62], 1.1)
  }
  for (const [key, list] of kinds) {
    const [kind, ring] = key.split(' ') as [Kind, string]
    plant(kind, list, Number(ring) as 0 | 1 | 2)
  }
}

const [COTTON, BAND, ROPE] = ['#e6dcc6', '#b0694c', '#cbbd9f']
/** The hammock between its two palms, hollowed where somebody lies in it every afternoon, with a cushion and a book. */
export function hammock({ k, to, at, whole }: Work) {
  const ends = PALMS.map((spot, i) => {
    const [lean, high, sway] = [[LEANS[1][1], 11.4, 24], [LEANS[0][1], 13, -16]][i]
    const [u, v] = go(go(spot, OUT + sway, leant(lean, 2.05 / high) * high / 12), OUT + sway + 90, 0.1 * Math.sin(6.28 * 2.05 / high) * high / 12)
    return new Vector3(u, at(...spot) + 1.75, v)
  })
  const [a, b] = ends
  const way = b.clone().sub(a).setY(0).normalize()
  const side = new Vector3(way.z, 0, -way.x)
  const middle = a.clone().lerp(b, 0.5)
  const low = at(middle.x, middle.z) + 0.5
  const along = (t: number) => a.clone().lerp(b, t).setY(low + (a.y - low) * Math.abs(2 * t - 1) ** 1.7 + (b.y - a.y) * t * Math.abs(2 * t - 1))
  const [from, until] = [0.14, 0.86]
  const cloth = (s: number, t: number) => {
    const w = t * 2 - 1
    const half = 0.15 + 0.56 * Math.sin(Math.PI * s) ** 0.6
    return along(from + (until - from) * s).addScaledVector(side, w * half).add(new Vector3(0, 0.34 * w * w * Math.sin(Math.PI * s) ** 0.6 - 0.05 * Math.sin(Math.PI * s * 2.2) ** 2 * (1 - w * w), 0))
  }
  const weave = (flip: boolean) => sheet(whole ? 40 : 20, whole ? 18 : 12, (s, t) => {
    const stripe = Math.abs(t - 0.22) < 0.07 || Math.abs(t - 0.78) < 0.07
    const p = cloth(flip ? 1 - s : s, t)
    if (flip) p.y -= 0.02
    return { p, colour: rgb(stripe ? BAND : COTTON), metres: [s * 3.9, t * 1.4] }
  })
  to.add(joined([weave(false)]), { name: 'hammock', frame: 'building', finish: 'canvas', casts: true, receives: true })
  k.group = 'garden things hammock'
  const cord = (p: Vector3, q: Vector3, r = 0.008, colour = ROPE) => {
    const d = q.clone().sub(p).normalize()
    const x = new Vector3().crossVectors(d, new Vector3(0, 1, 0)).normalize()
    const y = new Vector3().crossVectors(x, d)
    const ring = (m: Vector3) => [0, 1, 2].map((i): Point => m.clone().addScaledVector(x, Math.cos(i * 2.094) * r).addScaledVector(y, Math.sin(i * 2.094) * r).toArray())
    const [e, f] = [ring(p), ring(q)]
    for (let i = 0; i < 3; i++) k.quad('painted', e[(i + 1) % 3], e[i], f[i], f[(i + 1) % 3], colour)
  }
  for (const [end, s] of [[a, 0], [b, 1]] as const) {
    const knot = end.clone().lerp(cloth(s, 0.5), 0.35)
    cord(end, knot, 0.02)
    const n = whole ? 9 : 5
    for (let i = 0; i < n; i++) cord(knot, cloth(s, i / (n - 1)), whole ? 0.007 : 0.012)
    for (const y of [-0.03, 0.03]) k.lathe('painted', end.x, end.z, [[0.16, end.y + y - 0.035], [0.215, end.y + y], [0.16, end.y + y + 0.035]], ROPE, 12)
  }
  // a woven border hangs from both its edges in bows, and threads from that: it is what one sees of a hammock from far off
  const bow = (s: number) => 0.13 + 0.07 * Math.abs(Math.sin(s * Math.PI * 9))
  const hung = (s: number, t: number, down: number) => cloth(s, t).addScaledVector(side, (t * 2 - 1) * 0.03).add(new Vector3(0, 0.012 - down * Math.sin(Math.PI * Math.min(1, Math.max(0, s * 0.96 + 0.02))) ** 0.5, 0))
  const border = (t: number) => sheet(whole ? 72 : 36, 3, (s, d) => ({ p: hung(s, t, d * bow(s)), colour: rgb(d > 0.3 && d < 0.7 ? BAND : COTTON), metres: [s * 3.9, d * 0.2] }))
  const threads = (t: number) => sheet(whole ? 36 : 18, 1, (s, d) => ({ p: hung(s, t, bow(s) * 0.9 + d * 0.3), colour: rgb('#d9cbae'), metres: [s * 3.9 + t * 7, d] }))
  /** Both faces of it, as its finish shows one. */
  const turned = (shape: ReturnType<typeof sheet>) => ({ ...shape, index: Uint32Array.from([...shape.index!].reverse()), attributes: { ...shape.attributes, normal: values([...shape.attributes.normal.array].map((n) => -n), 3) } })
  const borders = [0, 1].map(border)
  to.add(joined([...borders, ...borders.map(turned)]), { name: 'hammock border', frame: 'building', finish: 'canvas', casts: true, receives: true })
  to.add(joined([0, 1].map(threads)), { name: 'hammock threads', frame: 'building', finish: 'straw', receives: true })
  // a cloth thrown over the edge on the side of whoever arrives
  const inland = beach(-1, 0)
  const near = side.x * inland[0] + side.z * inland[1] > 0 ? 1 : 0
  const pareo = sheet(8, 10, (s, d) => {
    const at_ = 0.5 + s * 0.17 + 0.012 * Math.sin(d * 9)
    const over = d < 0.45 ? cloth(at_, near ? 0.62 + d * 0.84 : 0.38 - d * 0.84).add(new Vector3(0, 0.03, 0)) : hung(at_, near, 0).addScaledVector(side, (near * 2 - 1) * (0.05 + 0.025 * Math.sin(s * 15))).add(new Vector3(0, -(d - 0.45) * (0.72 + 0.06 * Math.sin(s * 5)), 0))
    return { p: over, colour: rgb(d > 0.9 ? '#e8c46a' : Math.abs(d - 0.8) < 0.04 ? '#e9dcc4' : '#b9634a'), metres: [s, d] }
  })
  to.add(joined([pareo, turned(pareo)]), { name: 'garden things pareo', frame: 'building', finish: 'canvas', casts: true, receives: true })
  // the cushion and the open book
  const pillow = cloth(0.8, 0.5)
  const puff = sheet(12, 12, (s, t) => {
    const [x, z] = [s * 2 - 1, t * 2 - 1]
    const h = 0.17 * ((1 - x ** 4) * (1 - z ** 4)) ** 0.5
    return { p: pillow.clone().addScaledVector(way, x * 0.27).addScaledVector(side, -z * 0.42).add(new Vector3(0, 0.1 + h + x * 0.16, 0)), colour: rgb('#3f9a9c'), metres: [s, t] }
  })
  to.add(puff, { name: 'garden things cushion', frame: 'building', finish: 'canvas', casts: true, receives: true })
  const book = cloth(0.42, 0.56).add(new Vector3(0, 0.035, 0))
  for (const half of [-1, 1]) {
    const [p, q] = [way.clone().multiplyScalar(0.15 * half), side.clone().multiplyScalar(0.1)]
    const corner = (x: number, z: number, y: number): Point => book.clone().addScaledVector(p, x).addScaledVector(q, z).add(new Vector3(0, y, 0)).toArray()
    const page = [corner(0, 1, 0), corner(1, 1, 0.035), corner(1, -1, 0.035), corner(0, -1, 0)] as const
    if (half > 0) k.quad('painted', page[3], page[2], page[1], page[0], '#ddd5c2'), k.quad('painted', page[0], page[1], page[2], page[3], '#ddd5c2')
    else k.quad('painted', page[0], page[1], page[2], page[3], '#e4dcca'), k.quad('painted', page[3], page[2], page[1], page[0], '#8a2f2a')
  }
}

/** A pair of canvas shoes under it, and the crab that has moved into the left one. */
export function shoes({ to, at, whole }: Work) {
  const [around, up] = whole ? [20, 20] : [12, 10]
  const spot = beach(4.4, 24.3)
  const shoe = to.shape('canvas shoe', () => sheet(around, up, (s, all) => {
    const [t, inside] = [Math.min(1, all / 0.7), Math.max(0, all / 0.3 - 7 / 3)]
    // round the shoe from its heel, and up from its sole to the hem
    const a = s * Math.PI * 2
    const [x, z] = [Math.sin(a), -Math.cos(a)]
    const toe = (z + 1) / 2
    const width = (0.043 + 0.012 * Math.sin(toe * 3.1)) * (1 - 0.1 * (1 - toe))
    const top = 0.085 - 0.035 * smooth(0.45, 1, toe)
    const rise = t < 0.3 ? 0 : (t - 0.3) / 0.7
    const draw = 1 - 0.32 * rise ** 2.2
    const shift = -0.05 * rise ** 2 * smooth(0.3, 1, toe)
    const y = t < 0.3 ? t / 0.3 * 0.024 : 0.024 + rise * top
    return { p: new Vector3(x * width * (t < 0.3 ? 1.1 : draw), y, z * 0.142 * (t < 0.3 ? 1.03 : draw) + shift).lerp(new Vector3(x * width * 0.55, 0.03, z * 0.09), inside ** 0.6), colour: rgb(inside ? '#cdbfa4' : t < 0.3 ? '#ddd6c6' : Math.abs(t - 0.36) < 0.05 ? '#b3593f' : '#3f6f8f'), metres: [s, t] }
  }))
  const [u, v] = spot
  const turn = 1.1
  const pair = [[0, 0, turn], [0.15, 0.05, turn + 0.35]] as const
  to.crowd(shoe, pair.map(([x, z, t]) => ({ at: [u + x, at(u + x, v + z) + 0.065, v + z] as const, turn: t, size: 1.15 })), { name: 'garden things shoes', frame: 'building', finish: 'canvas', casts: true, receives: true })
  const crab = new Growth()
  const [SHELL, PALE, LEG] = ['#c79a6c', '#e6d3b4', '#b8452c'].map(rgb)
  const sides = (many: number) => (whole ? many : 4)
  for (let i = 0; i < 9; i++) ball(crab, new Vector3(Math.sin(i * 0.75) * 0.02 * (1 - i / 10), 0.105 + i * 0.0055, -0.03 - i * 0.006 + Math.cos(i * 0.75) * 0.016), 0.031 * (1 - i / 11), i % 2 ? SHELL : PALE, sides(8))
  ball(crab, new Vector3(0, 0.1, 0.012), 0.018, LEG, sides(7))
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) crab.stem([new Vector3(side * 0.012, 0.1, 0.012 - i * 0.008), new Vector3(side * (0.045 + i * 0.006), 0.123, 0.03 - i * 0.02), new Vector3(side * (0.066 + i * 0.004), 0.086, 0.04 - i * 0.026)], (j) => 0.005 - j * 0.0012, () => LEG, 4)
    crab.stem([new Vector3(side * 0.01, 0.112, 0.02), new Vector3(side * 0.012, 0.135, 0.034)], () => 0.0022, () => LEG, 3)
    ball(crab, new Vector3(side * 0.012, 0.137, 0.034), 0.0052, rgb('#15110f'), sides(5))
    ball(crab, new Vector3(side * 0.03, 0.098, 0.046), side > 0 ? 0.015 : 0.011, LEG, sides(6))
  }
  to.crowd(to.shape('hermit crab', () => crab.build()), [{ at: [u, at(u, v) + 0.07, v], turn, size: 1.15 }], { name: 'garden things crab', frame: 'building', finish: 'frond', casts: true })
}

const LACQUER = '#8a4a34'
/** An outrigger canoe drawn up on the sand, its float on two booms. */
export function canoe({ to, k, at, whole }: Work) {
  const [su, sv] = beach(2, 7.6)
  const bow = go([su, sv], OUT - 38, 7.4)
  const way = new Vector3(bow[0] - su, 0, bow[1] - sv).normalize()
  const side = new Vector3(way.z, 0, -way.x)
  /** From its own axes: along it from the stern, to its left, and up from the sand. */
  const place = (x: number, z: number, y: number) => {
    const p = new Vector3(su, 0, sv).addScaledVector(way, x).addScaledVector(side, z)
    const [foot, head] = [at(su, sv), at(...bow)]
    return p.setY(foot + (head - foot) * x / 7.4 + y + 0.02)
  }
  const sheer = (t: number) => 0.42 + 0.42 * Math.abs(2 * t - 1) ** 3.2
  const hull = (inside: boolean) => sheet(whole ? 30 : 16, 12, (s, t) => {
    const a = (t - 0.5) * Math.PI
    const k_ = inside ? 0.88 : 1
    const beam = 0.31 * Math.sin(Math.PI * Math.min(0.995, Math.max(0.005, s))) ** 0.55 * k_
    const y = (1 - Math.cos(a) ** 0.8) * sheer(s)
    const reach = 7.4 * (0.5 + (s - 0.5) * (0.87 + 0.13 * y / sheer(s)))
    const rocker = 0.2 * Math.abs(2 * s - 1) ** 5 * (1 - y / sheer(s))
    return { p: place(reach, (inside ? 1 : -1) * Math.sin(a) * beam * (0.8 + 0.2 * Math.abs(Math.sin(a))), y + rocker + (inside ? 0.035 * Math.cos(a) : 0)), colour: rgb(inside ? '#b28a5e' : Math.abs(t - 0.5) > 0.44 ? '#d8c49a' : LACQUER), metres: [s * 7.4, t] }
  })
  to.add(joined([hull(false), hull(true)]), { name: 'canoe', frame: 'building', finish: 'gloss', casts: true, receives: true })
  k.group = 'canoe things'
  const pole = (points: readonly Vector3[], r: number, colour: string, sides = 6) => {
    for (let i = 0; i + 1 < points.length; i++) {
      const d = points[i + 1].clone().sub(points[i]).normalize()
      const x = new Vector3().crossVectors(d, new Vector3(0, 1, 0.01)).normalize()
      const y = new Vector3().crossVectors(x, d)
      const ring = (p: Vector3): Point[] => Array.from({ length: sides }, (_, n) => p.clone().addScaledVector(x, Math.cos(n / sides * 6.283) * r).addScaledVector(y, Math.sin(n / sides * 6.283) * r).toArray())
      const [e, f] = [ring(points[i]), ring(points[i + 1])]
      for (let n = 0; n < sides; n++) k.quad('painted', e[(n + 1) % sides], e[n], f[n], f[(n + 1) % sides], colour)
    }
  }
  pole([place(1.5, 1.75, 0.18), place(2.2, 1.75, 0.1), place(5.2, 1.75, 0.1), place(6, 1.75, 0.24)], 0.085, LACQUER)
  for (const x of [2.5, 4.8]) pole([place(x, -0.4, 0.5), place(x, 0.5, 0.56), place(x, 1.3, 0.5), place(x, 1.75, 0.14)], 0.032, '#c9a878', 5)
  for (const x of [2.1, 3.6, 5.1]) k.quad('painted', place(x - 0.12, 0.29, 0.4).toArray(), place(x - 0.12, -0.29, 0.4).toArray(), place(x + 0.12, -0.29, 0.4).toArray(), place(x + 0.12, 0.29, 0.4).toArray(), '#c9a878')
  pole([place(2.6, 0.12, 0.44), place(4.1, -0.05, 0.46)], 0.018, '#d9bf92', 5)
}

/** What the sea and the trees have left on the sand: nuts, a bleached branch, shells. */
export function drift({ to, at, whole, random }: Work) {
  const nuts = new Growth()
  const put = (out: number, along: number, r: number, tone: string, sides: number, sink = 0.25) => {
    const [u, v] = beach(out, along)
    ball(nuts, new Vector3(u, at(u, v) + r * (1 - sink) + 0.05, v), r, rgb(tone), sides)
  }
  for (const [out, along, tone] of [[5.2, 20.9, '#7d5a38'], [3.4, 31.4, '#7d8a3c'], [4.9, 21.3, '#8a6a44'], [-5.2, 31.6, '#74553a'], [6.2, 34, '#87693f'], [-6, 2.5, '#7f8c40'], [8.6, -3.2, '#7d5a38']] as const) put(out, along, 0.13, tone, whole ? 12 : 8)
  const [u, v] = beach(9.6, 15.5)
  const log = [[0, 0, 0.1], [0.8, 0.25, 0.13], [1.7, 0.2, 0.1], [2.4, 0.5, 0.3]].map(([a, b, y]) => new Vector3(u - a * 0.5, at(u - a * 0.5, v - a) + y, v - a + b))
  nuts.stem(log, (i) => 0.1 - i * 0.022, () => rgb('#a89c8d'), 7)
  nuts.stem([log[1], log[1].clone().add(new Vector3(-0.35, 0.35, -0.3))], (i) => 0.045 - i * 0.03, () => rgb('#9d9182'), 5)
  for (let i = 0; i < (whole ? 40 : 0); i++) {
    const along = -10 + random() * 46
    put(edge(along) - 5 - random() ** 2 * 7, along, 0.014 + random() * 0.026, ['#f0e4d2', '#e3b99a', '#d8cdb9'][i % 3], 7, 0.5)
  }
  // leaves of the sea trumpet, curled and brown or still yellow, and twigs, most of them where the water left them
  const [shyU, shyV] = beach(-0.7, 0)
  const lie = new Vector3(shyU, 1, shyV).normalize() // away from the low sun, or they glare
  for (let i = 0; i < (whole ? 120 : 22); i++) {
    const along = -14 + random() * 54
    const out = i % 3 ? edge(along) - 5 - random() * 1.6 - 1.2 * Math.sin(along * 0.5) : wood(along) + 1 + random() ** 1.6 * 13
    if (Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) < 9) continue // nothing flat lies under the lens
    const [x, z] = beach(out, along)
    const [long, wide, turn, curl] = [0.07 + random() * 0.09, 0.03 + random() * 0.035, random() * 6.3, 0.01 + random() * 0.035]
    const tone = rgb(['#7a5631', '#a8803f', '#5d452c', '#94733f', '#6f7a38'][i % 5])
    const y = at(x, z) + 0.065
    const corner = (a: number, b: number, up: number) => new Vector3(x + Math.cos(turn) * a - Math.sin(turn) * b, y + up, z + Math.sin(turn) * a + Math.cos(turn) * b)
    const [foot, left, far_, tip, near_, right] = [corner(-long, 0, 0), corner(-0.3 * long, wide, curl), corner(0.45 * long, wide * 0.85, curl), corner(long, 0, curl * 0.4), corner(0.45 * long, -wide * 0.85, curl), corner(-0.3 * long, -wide, curl)]
    for (const q of [foot, left, far_, foot, far_, tip, foot, tip, near_, foot, near_, right]) nuts.corner(q, lie, q === tip ? mix(tone, rgb('#3a2a1a'), 0.4) : tone, 0)
  }
  to.add(nuts.build(), { name: 'drift', frame: 'building', finish: 'frond', casts: true, receives: true })
}

/** Flat on the sand: the steps of somebody who walked from the wood to the hammock, and of somebody who went to the jetty, and the shade of palm leaves before whoever arrives. */
export function marks({ to, at, whole, detail }: Work) {
  const [position, dark]: number[][] = [[], []]
  const random = chance(41)
  const put = ([u, v]: Spot, how: number) => {
    position.push(u, at(u, v) + 0.072, v)
    dark.push(how)
  }
  const press = (spot: Spot, way: number, long: number, wide: number) => {
    const many = whole ? 12 : 6
    const rim = (i: number): Spot => go(go(spot, way, Math.cos(i / many * 6.2832) * long), way + 90, Math.sin(i / many * 6.2832) * wide)
    // the side of it that lies towards the sun is the darker
    for (let i = 0; i < many; i++) put(go(spot, OUT + 15, wide * 0.3), 0.34), put(rim(i + 1), 0), put(rim(i), 0)
  }
  const [wander, home] = [beach(ARRIVAL[0] - 2, ARRIVAL[1] - 1.6), beach(ARRIVAL[0] - 1, ARRIVAL[1] - 2.4)]
  for (const [[u, v], [p, q]] of [[wander, beach(4.2, 23.2)], [home, beach(-2.4, 0.4)]]) {
    const [far, way] = [Math.hypot(p - u, q - v), Math.atan2(p - u, v - q) / RAD]
    for (let n = 0; n * 0.72 < far; n++) {
      const s = n * 0.72 + (random() - 0.5) * 0.1
      const side = (n % 2 * 2 - 1) * 0.11 + 0.5 * Math.sin(s * 0.5) + 0.12 * Math.sin(s * 1.7)
      const turn = way + Math.atan(0.25 * Math.cos(s * 0.5)) / RAD + (n % 2 * 2 - 1) * 7
      const foot = go(go([u, v], way, s), way + 90, side)
      press(go(foot, turn, 0.07), turn, 0.1, 0.055)
      press(go(foot, turn, -0.085), turn, 0.062, 0.042)
    }
  }
  const crown = beach(-6.4, 23.7)
  const pairs = whole ? 24 : detail.shadows ? 14 : 10
  for (let i = 0; i < 8; i++) {
    const long = 5.4 + 1.3 * Math.sin(i * 2.3)
    const way = i * 38 + 9 * Math.sin(i * 4)
    const rib = (t: number) => go(go(crown, way, long * t), way + 90, 1.1 * t * t)
    /** A strip that is dark along its middle and gone at its edges. */
    const strip = (a: Spot, b: Spot, half: number, lies: number, how: number) => {
      const middle: Spot = [a[0] * 0.55 + b[0] * 0.45, a[1] * 0.55 + b[1] * 0.45]
      for (const side of [-90, 90]) {
        const out = go(middle, lies + side, half)
        for (const [p, q] of side < 0 ? [[a, out], [out, b]] : [[out, a], [b, out]]) put(middle, -how), put(p, p === out ? 0 : -how * 0.6), put(q, q === out ? 0 : -how * 0.6)
      }
    }
    for (let n = 0; n < 5; n++) strip(rib(n / 5), rib((n + 1.15) / 5), 0.06, way, 0.42)
    for (let n = 0; n < pairs; n++) for (const side of [-1, 1]) {
      const t = 0.12 + 0.88 * (n + random() * 0.5) / pairs
      const reach = (1.25 - 0.9 * t * t) * Math.min(1, t * 5) * (0.8 + random() * 0.25)
      const lies = way + 20 * t + side * (48 - 14 * t)
      const foot = rib(Math.min(1, t))
      strip(foot, go(foot, lies, reach), whole ? 0.07 : 0.12, lies, 0.4)
    }
  }
  to.add(shapeOf({ position: values(position, 3), dark: values(dark, 1) }), { name: 'drift marks', frame: 'building', finish: 'shade' })
}

/** What grows on the open sand: thin grass in tufts, and the goat's-foot vine that creeps out from the wood with its round leaves and a flower here and there. */
export function runners({ to, at, whole, detail }: Work) {
  const random = chance(23)
  const grass = (seed: number) => () => {
    const made = new Growth()
    const own = chance(seed)
    const up = new Vector3(0, 1, 0)
    for (let i = 0; i < (whole ? 46 : 20); i++) { // stiff blades that fan out from a hand's breadth of sand and bend at their tips
      const [a, lean, long] = [i * 2.39996, 0.08 + 0.5 * (i / 46) + own() * 0.12, 0.26 + own() * 0.3]
      const way = new Vector3(Math.sin(a), 0, Math.cos(a))
      const side_ = new Vector3(way.z, 0, -way.x).multiplyScalar(whole ? 0.006 : 0.011)
      const foot = way.clone().multiplyScalar(own() * 0.1).setY(0)
      const knee = foot.clone().addScaledVector(way, long * 0.6 * lean).addScaledVector(up, long * 0.62)
      const tip = knee.clone().addScaledVector(way, long * (0.16 + lean * 0.6)).addScaledVector(up, long * (0.34 - lean * 0.3))
      const tone = mix(rgb('#5f7434'), rgb('#a59a58'), own())
      const end = mix(tone, rgb('#c9b67a'), 0.5)
      const n = way.clone().multiplyScalar(0.3).add(up).normalize()
      const [p, q, r, s] = [foot.clone().sub(side_), foot.clone().add(side_), knee.clone().add(side_), knee.clone().sub(side_)]
      for (const [at_, colour, loose] of [[p, tone, 0], [q, tone, 0], [r, tone, 0.1], [p, tone, 0], [r, tone, 0.1], [s, tone, 0.1], [s, tone, 0.1], [r, tone, 0.1], [tip, end, 0.25]] as const) made.corner(at_, n, colour, loose)
    }
    return made.build()
  }
  const spots = [[-5, 12.3], [-4.6, 11.6], [-5.5, 11.5], [-4.1, 12], [-3.2, 10.2], [-3.7, 9.6], [-0.6, 28.1], [-0.1, 28.7], [-1.2, 28.9], [-9.3, 12.2], [-8.4, 11.1], [-3.4, 33.6], [-1, 38.5], [1.6, 35.9], [-6, -3.5], [-5.2, -5.6], [-3, -12], [0, -18]]
  const more = Array.from({ length: detail.corners ? 70 : whole ? 24 : 6 }, () => {
    const along = (random() - 0.35) * 110
    return [wood(along) + 2 + random() ** 1.5 * 7, along]
  }).filter(([out, along]) => (out < ARRIVAL[0] + 1 || Math.abs(along - ARRIVAL[1]) > 4 + (out - ARRIVAL[0]) * 0.9) && Math.hypot(out - ARRIVAL[0], along - ARRIVAL[1]) > 4 && Math.hypot(out + 12, along - 26.3) > 7 && Math.abs(along) > 3)
  const stands = [...spots, ...more].map(([out, along], i) => {
    const [u, v] = beach(out, along)
    return { i, at: [u, at(u, v) + 0.03, v] as const, turn: random() * 6.3, size: 0.7 + random() * 0.7, colour: new Color(0.95 + random() * 0.2, 0.95 + random() * 0.1, 0.8) }
  })
  for (const n of [0, 1]) to.crowd(to.shape(`grass ${n}`, grass(300 + n)), stands.filter(({ i }) => i % 2 === n).map(({ i: _, ...stand }) => stand), { name: `drift grass ${n}`, frame: 'building', finish: 'frond', casts: true, receives: true })
  const vine = new Growth()
  const [STEM, LEAF, YOUNG, FLOWER] = ['#6f7a3e', '#52702f', '#83a045', '#c65a9a'].map(rgb)
  const up = new Vector3(0, 1, 0)
  const shy = beach(-0.7, 0) // leaves turn a little from the low sun, or they glare like paper
  for (const [out, along, way, long] of [[-7.4, 9.8, 34, 4.6], [-7.8, 11, 24, 4.2], [-7, 8.6, 12, 5.2], [-7.2, 28.6, -34, 4.4], [-6.4, 29.6, -14, 5], [-9.6, 32, 12, 5.4]].slice(0, detail.shadows ? 6 : 4)) {
    const points: Vector3[] = []
    for (let s = 0; s <= long; s += 0.22) {
      const [x, z] = go(beach(out, along), OUT - way + 16 * Math.sin(s * 1.3 + along), s)
      points.push(new Vector3(x, at(x, z) + 0.056 + 0.012 * Math.sin(s * 5), z))
    }
    vine.stem(points, () => 0.007, () => STEM, 3)
    points.forEach((p, i) => {
      for (const s of [-1, 1]) {
        const [turn, r] = [random() * 0.9 + (s > 0 ? 0.6 : 3.7) - way * RAD, (0.06 + random() * 0.035) * (1.3 - 0.5 * i / points.length) * (whole ? 1.15 : 1.35)]
        const middle = p.clone().add(new Vector3(Math.cos(turn) * 0.1, 0.035 + random() * 0.04, Math.sin(turn) * 0.09))
        const tone = mix(LEAF, YOUNG, random() * 0.5 + 0.5 * i / points.length)
        const n = up.clone().add(new Vector3(shy[0] + random() * 0.4 - 0.2, 0, shy[1] + random() * 0.4 - 0.2)).normalize()
        const rim = (k: number) => middle.clone().add(new Vector3(Math.cos(turn + k * 1.0472) * r * (k % 6 ? 1 : 0.72), 0.012 * Math.sin(k * 2), Math.sin(turn + k * 1.0472) * r * (k % 6 ? 1 : 0.72)))
        for (let k = 0; k < 6; k += whole ? 1 : 1.5) for (const q of [middle, rim(k), rim(k + (whole ? 1 : 1.5))]) vine.corner(q, n, q === middle ? mix(tone, YOUNG, 0.4) : tone, 0.02)
      }
      if (whole && i % 7 === 3) for (let k = 0; k < 5; k++) for (const [r, h, t] of [[0, 0.05, 0], [0.034, 0.085, 0], [0.034, 0.085, 1.2566]] as const) vine.corner(p.clone().add(new Vector3(Math.cos(k * 1.2566 + t) * r, h, Math.sin(k * 1.2566 + t) * r)), up, r ? FLOWER : mix(FLOWER, rgb('#7a2a5c'), 0.6), 0.02)
    })
  }
  to.add(vine.build(), { name: 'drift vine', frame: 'building', finish: 'frond', casts: true, receives: true })
}

/** The shadows of sharks and a ray over the sand, and two white terns. */
export function company({ to }: Work, sea: number, random: Random) {
  const fish = (half: readonly (readonly [z: number, x: number])[]) => {
    const points: number[] = []
    for (let i = 0; i + 1 < half.length; i++) {
      const [[z0, x0], [z1, x1]] = [half[i], half[i + 1]]
      points.push(-x0, 0, z0, x0, 0, z0, x1, 0, z1, -x0, 0, z0, x1, 0, z1, -x1, 0, z1)
    }
    return shapeOf({ position: values(points, 3) })
  }
  const shark = to.shape('shark', () => fish([[0.62, 0.01], [0.5, 0.07], [0.3, 0.1], [0.24, 0.3], [0.1, 0.11], [-0.2, 0.06], [-0.26, 0.11], [-0.34, 0.04], [-0.5, 0.02], [-0.66, 0.13], [-0.58, 0.01]]))
  const ray = to.shape('ray', () => fish([[0.55, 0.04], [0.4, 0.3], [0.08, 0.72], [-0.2, 0.3], [-0.36, 0.06], [-1.15, 0.01]]))
  const about = { frame: 'building', finish: 'swimmer', spare: 'detail' } as const
  const y = sea + 0.09
  const spots = [go([HUTS[1].u, HUTS[1].v], 200, 9), go([HUTS[3].u, HUTS[3].v], 300, 11), go([HUTS[2].u, HUTS[2].v], 190, 10), go([HUTS[0].u, HUTS[0].v], 250, 9)]
  to.crowd(shark, [...spots, ...spots.slice(0, 2).map((spot) => go(spot, 90, 4))].map(([u, v]) => ({ at: [u, y, v] as const, size: 0.9 + random() * 0.4 })), { ...about, name: 'people of the lagoon' })
  to.crowd(ray, [{ at: [...[go(spots[1], 200, 7)].map(([u]) => u), y, go(spots[1], 200, 7)[1]] as unknown as [number, number, number], size: 1.1 }], { ...about, name: 'people rays' })
  const birds = new Growth()
  for (const [bearing, far, high, turn] of [[272, 58, 17, 0.4], [275, 66, 20, 0.9]] as const) {
    const [u, v] = go(beach(-11, 18), bearing, far)
    const p = (x: number, yy: number, z: number) => new Vector3(u + x * Math.cos(turn) + z * Math.sin(turn), sea + high + yy, v - x * Math.sin(turn) + z * Math.cos(turn))
    const n = new Vector3(0, 1, 0)
    for (const s of [-1, 1]) for (const [a, b, c] of [[p(0, 0, 0.1), p(0, 0, -0.1), p(s * 0.3, 0.16, 0.02)], [p(s * 0.3, 0.16, 0.06), p(s * 0.22, 0.13, -0.09), p(s * 0.72, 0.05, -0.16)]]) for (const q of [a, b, c]) birds.corner(q, n, rgb('#ebe7dc'), 0)
    for (const q of [p(-0.05, 0, 0), p(0.05, 0, 0), p(0, 0, 0.24), p(-0.05, 0, 0), p(0.05, 0, 0), p(0, 0, -0.34)]) birds.corner(q, n, rgb('#ebe7dc'), 0)
  }
  to.add(birds.build(), { name: 'people terns', frame: 'building', finish: 'frond', spare: 'detail' })
}

/** The floor of the wood: old leaves, sand between them, and shade. */
export function paintShore(pen: Pen) {
  const random = chance(9)
  const trace = (line: readonly Spot[]) => {
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    pen.closePath()
  }
  const row = (out: (along: number) => number) => Array.from({ length: 61 }, (_, i) => beach(out(-180 + i * 6), -180 + i * 6))
  trace([...row(wood), ...row(() => -230).reverse()])
  pen.fillStyle = '#354a24'
  pen.fill()
  trace([...row((along) => edge(along) + 30), ...row(wood).reverse()])
  pen.fillStyle = '#e6dac2'
  pen.fill()
  // leaves beyond number, light ones and dark, as a low wood is from above
  for (let i = 0; i < 11000; i++) {
    const along = (random() - 0.5) * 340
    const [u, v] = beach(wood(along) - 2 - random() ** 1.1 * 172, along)
    const r = 0.35 + random() ** 2 * 1.5
    pen.globalAlpha = 0.45 + random() * 0.4
    pen.fillStyle = ['#22351b', '#2f4620', '#3a5526', '#466230', '#52703a', '#283d1d', '#364f24'][i % 7]
    pen.beginPath()
    pen.ellipse(u, v, r, r * (0.45 + random() * 0.5), random() * 3, 0, 7)
    pen.fill()
  }
  // whole crowns over them, each with its shade beside it and light on its head, for where no tree can stand
  for (let i = 0; i < 1500; i++) {
    const [u, v] = beach(wood(0) - 7 - random() * 165, (random() - 0.5) * 340)
    const r = 1.3 + random() * 2.1
    const crown = (x: number, y: number, wide: number, tone: string, alpha: number) => {
      pen.globalAlpha = alpha
      pen.fillStyle = tone
      pen.beginPath()
      pen.ellipse(x, y, wide, wide * 0.88, i, 0, 7)
      pen.fill()
    }
    const sun = beach(1, 0) // the light comes over the water
    crown(u - sun[0] * r * 0.55, v - sun[1] * r * 0.55, r, '#18260f', 0.55)
    crown(u, v, r * 0.8, ['#3b5526', '#425d2a', '#334b22', '#4a642f'][i % 4], 0.6)
    for (let n = 0; n < 16; n++) { // tufts of leaves, the brighter the nearer to the light
      const [turn, far] = [random() * 6.3, r * (0.35 + random() * 0.75)]
      const lit = (Math.sin(turn) * sun[0] + Math.cos(turn) * sun[1]) * far / r
      crown(u + Math.sin(turn) * far, v + Math.cos(turn) * far, r * (0.1 + random() * 0.16), lit > 0.35 ? '#86a04e' : lit > -0.1 ? '#5f7c39' : '#2b411c', 0.75)
    }
  }
  pen.globalAlpha = 1
  for (let i = 0; i < 1500; i++) { // dead leaves where the sand ends
    const along = (random() - 0.5) * 340
    const [u, v] = beach(wood(along) + 2 - random() * 7, along)
    pen.fillStyle = ['rgba(104,92,52,.5)', 'rgba(74,62,40,.4)', 'rgba(150,116,72,.5)'][i % 3]
    pen.beginPath()
    pen.ellipse(u, v, 0.15 + random() * 0.5, 0.1 + random() * 0.2, random() * 3, 0, 7)
    pen.fill()
  }
  for (let along = -176; along < 176; along += 4) shade(pen, ...beach(wood(along) - 3, along), 5.5, 0.3)
  // the path from the jetty into the wood
  pen.strokeStyle = '#b9aa88'
  pen.lineCap = 'round'
  pen.lineWidth = 1.4
  pen.beginPath()
  pen.moveTo(...beach(-8, 0))
  pen.quadraticCurveTo(...beach(-30, 2), ...beach(-60, -14))
  pen.stroke()
}
