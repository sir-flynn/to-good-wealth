import { Matrix4, Vector3 } from 'three'
import type { Shape } from '../../kit/shape'
import { shapeOf, values } from '../../kit/shape'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { skinAt } from './form'
import { TAIL, type Whale, WHALES } from './measures'
import { type At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

const RAD = Math.PI / 180
const mix = (a: string, b: string, t: number) => {
  const part = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, '0')).join('')}`
}
const [HIDE, PALE] = ['#4a494c', '#7d7b79']
/** Paler low on the head, where the jaw and its white lips are. */
const tint = (t: number, a: number) => mix(HIDE, PALE, 0.55 * smooth(0.16, 0.24, Math.min(a, 1 - a)) * smooth(0.66, 0.8, t))
/** Round her skin as the finish counts it: from her back down either side alike. */
const folded = (a: number) => Math.min(a, 1 - a)

function body(s: Solid, whale: Whale, across: number, round: number) {
  const lines = Array.from({ length: across + 1 }, (_, i) => { const t = i / across; return t < 0.72 ? t / 0.72 * 0.91 : 0.91 + 0.09 * (1 - (1 - (t - 0.72) / 0.28) ** 1.6) }) // closest where her brow bends
  s.skin('hide', across, round, (t, a) => skinAt(whale, t, a), (i, j) => tint(lines[i], j / round), { lines, metres: (t, a) => [t, folded(a)], flip: true })
}

interface Patch { /** Its middle, as shares along her and round her. */ t: number; round: number; long: number; high: number; across: number; up: number }
/** A finer piece of her skin laid over the rest, with `out` metres of fold at so many metres ahead and up from its middle. It sinks into her at its edge. */
function patch(s: Solid, whale: Whale, { t, round, long, high, across, up }: Patch, out: (x: number, y: number) => number, dark: (x: number, y: number) => number) {
  const turn = whale.long * 0.5 // about as many metres as it is round her
  const spot = (i: number, j: number) => [(i - 0.5) * long, (j - 0.5) * high] as const
  const on = (i: number, j: number) => { const [x, y] = spot(i, j); return [t + x / whale.long, round + y / turn] as const }
  s.skin('hide', across, up, (i, j) => {
    const edge = smooth(0, 0.3, Math.min(i, 1 - i)) * smooth(0, 0.3, Math.min(j, 1 - j))
    return skinAt(whale, ...on(i, j), 0.004 + out(...spot(i, j)) * edge - 0.006 * (1 - edge))
  }, (i, j) => mix(tint(...on(i / across, j / up)), '#171311', dark(...spot(i / across, j / up))), { metres: (i, j) => { const [a, b] = on(i, j); return [a, folded(b)] }, flip: true })
}

const hump = (d: number, wide: number) => Math.exp(-((d / wide) ** 2))
/** Her eye: small for her, low behind the corner of the mouth, sunk among folds, and brown. */
function eye(s: Solid, whale: Whale, fine: boolean) {
  const at = { t: 0.728, round: 0.728 }
  const wave = (x: number, y: number) => 0.13 * Math.sin(x * 23 + 1) + 0.1 * Math.sin(y * 31 + x * 9)
  patch(s, whale, { ...at, long: 0.95, high: 0.62, across: fine ? 90 : 58, up: fine ? 64 : 42 }, (x, y) => {
    const open = Math.hypot(x / 0.058, (y + 0.004 - x * 0.12) / 0.023)
    const far = Math.hypot((x + 0.02) / 0.075, y / 0.046) + wave(x, y)
    const turn = Math.atan2(y, x)
    // two heavy lids, a pouch below, and creases that run back from the corner
    const folds = [[2.3, 0.013, 1.5], [3.15, 0.008, 1.2], [2.5, 0.009, -1.6], [4.3, 0.005, 2.1]].reduce((sum, [r, high, way]) => sum + high * hump(far - r - 0.25 * Math.sin(turn * 2 + r), 0.34) * Math.max(0, Math.cos((turn - way) * 0.8)) ** 1.5, 0)
    const creases = [-0.5, 0.05, 0.55].reduce((sum, slope, i) => sum - 0.006 * hump(y - slope * (x + 0.07) - 0.01 * Math.sin(x * 26 + i), 0.015) * smooth(-0.1, -0.15, x) * smooth(-0.34, -0.2, x), 0)
    return 0.06 * hump(far, 3.3) - 0.05 * (1 - smooth(0.66, 1.08, open)) + 0.016 * hump(open - 1.45, 0.34) * (y > 0 ? 1.5 : 0.8) + folds + creases
  }, (x, y) => 0.75 * (1 - smooth(0.9, 1.35, Math.hypot(x / 0.058, (y + 0.004 - x * 0.12) / 0.023))))
  // the ball in it: a dark white, a brown iris with a dark edge, and the long pupil of a whale
  const [heart, face, ahead, above] = [skinAt(whale, at.t, at.round, -0.008), skinAt(whale, at.t, at.round, 0.1), skinAt(whale, at.t + 0.002, at.round), skinAt(whale, at.t, at.round + 0.002)].map((each) => new Vector3(...each))
  const z = face.clone().sub(heart).normalize()
  const x = ahead.sub(skinVector(whale, at)).projectOnPlane(z).normalize()
  const y = above.sub(skinVector(whale, at)).projectOnPlane(z).projectOnPlane(x).normalize()
  const spot = (a: number, b: number, c: number): At => heart.clone().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c).toArray() as unknown as At
  const [sides, rings] = fine ? [28, 18] : [20, 12]
  s.skin('lens', sides, rings, (k, r) => {
    const [a, b] = [k * Math.PI * 2, r * 1.45]
    return spot(Math.cos(a) * Math.sin(b) * 0.06, Math.sin(a) * Math.sin(b) * 0.06, Math.cos(b) * 0.06)
  }, (i, j) => {
    const [a, b] = [i / sides * Math.PI * 2, Math.sin(j / rings * 1.45)]
    const pupil = Math.hypot(Math.cos(a) * b / 0.25, Math.sin(a) * b / 0.15)
    return pupil < 1 ? '#050403' : b < 0.52 ? mix('#7a4a22', '#3a2010', (b - 0.15) * 2.4) : b < 0.6 ? '#120b07' : '#3a302b'
  })
  s.ball('lens', spot(0.012, 0.016, 0.0565), [0.0042, 0.0042, 0.0042], '#ffffff', 6)
}
const skinVector = (whale: Whale, { t, round }: { t: number; round: number }) => new Vector3(...skinAt(whale, t, round))

/** The blowhole: one slit, bent like an S, at the front of the head on the left, between two swollen lips. */
const HOLE = { t: 0.925, round: 0.95 }
function blowhole(s: Solid, whale: Whale, fine: boolean) {
  const size = whale.long / 11.5
  const from = (x: number, y: number) => Math.abs(y / size - 0.035 * Math.sin(x / size * 9)) / 0.05 + 4 * Math.max(0, Math.abs(x / size) - 0.24) / 0.24
  patch(s, whale, { ...HOLE, long: 0.95 * size, high: 0.6 * size, across: fine ? 40 : 18, up: fine ? 32 : 14 },
    (x, y) => size * (0.05 * hump(from(x, y) - 1.5, 1) - 0.07 * hump(from(x, y), 0.55)), (x, y) => 0.95 * hump(from(x, y), 0.62))
}

/** The tail of one going down: the stock upright, and the flukes spread above it, three metres and a half across. */
function tail(s: Solid, fine: boolean) {
  const [u, v] = TAIL
  s.place = new Matrix4().makeTranslation(u, 0, v).multiply(new Matrix4().makeRotationY(-70 * RAD)) // x is where her belly looks, z along the flukes
  const n = fine ? 18 : 9
  const lean = (y: number) => -0.1 * Math.max(0, y) ** 1.35
  s.skin('hide', n, fine ? 12 : 6, (a, t) => {
    const y = -0.9 + 3.5 * t
    const [thick, flat] = [0.56 - 0.45 * smooth(0, 1, t), 0.4 - 0.31 * smooth(0, 0.95, t)]
    const turn = a * Math.PI * 2
    const keelAt = 0.16 * Math.max(0, -Math.cos(turn) - 0.7) * (1 - t)
    return [lean(y) + Math.cos(turn) * (thick + keelAt), y, -Math.sin(turn) * flat]
  }, HIDE, { metres: (a, t) => [0.05 + t * 0.2, a] })
  const root = 2.28
  for (const way of [1, -1]) for (const face of [1, -1]) s.skin('hide', fine ? 20 : 10, fine ? 8 : 4, (k, w) => {
    // broad triangles: the front edge sweeps back to the tip, the hind edge is all but straight, with a notch between the two
    const front = -0.45 + 1.26 * k ** 1.35
    const hind = 0.8 + 0.1 * Math.sin(Math.PI * k ** 0.8) - 0.3 * (1 - k) ** 9 + 0.03 * k
    const y = root + front + (hind - front) * w
    const thick = (0.085 * (1 - k) ** 1.4 + 0.01) * Math.sin(Math.PI * Math.min(1, w * 1.02) ** 0.62)
    const droop = -0.34 * k ** 1.9 - 0.12 * Math.sin(k * 2.6)
    return [lean(y) + droop * 0.9 + face * thick, y, way * (0.02 + k * 1.82)]
  }, (i) => mix(HIDE, '#2f2c2b', 0.35 * i / 20), { flip: way * face > 0, metres: (k, w) => [0.68 + w * 0.04, k * 0.6 + (way + 1) * 0.3] })
  s.place = new Matrix4()
}

interface Puff { at: At; size: number; /** How thick it still is, from one at the hole to nothing where it is gone. */ thick: number }
function puffs(list: readonly Puff[], random: () => number): Shape {
  const [position, puff, thick, index]: [number[], number[], number[], number[]] = [[], [], [], []]
  for (const { at, size, thick: left } of list) {
    const own = random()
    const first = position.length / 3
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(...at)
      puff.push(x, y, size, own)
      thick.push(left)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  return shapeOf({ position: values(position, 3), puff: values(puff, 4), thick: values(thick, 1) }, index)
}

/** The bushy blow, which leaves the front of the head on the left and leans forward and to the left by half a right angle. */
function blow(whale: Whale, count: number, random: () => number): Puff[] {
  const turn = whale.heading * RAD
  const [ahead, left] = [new Vector3(Math.cos(turn), 0, Math.sin(turn)), new Vector3(Math.sin(turn), 0, -Math.cos(turn))]
  const from = new Vector3(...skinAt(whale, HOLE.t, HOLE.round, 0.04))
  return Array.from({ length: count }, (_, i) => {
    const far = (i + random()) / count
    const reach = whale.blow! * far // a narrow jet at the hole that opens into a bush, and hangs where its force is spent
    const loose = 0.03 + 0.5 * reach ** 1.25 * 0.42
    const at = from.clone().addScaledVector(ahead, reach * 0.55).addScaledVector(left, reach * 0.36)
    at.y += reach * 0.86 - 0.055 * reach ** 2
    at.add(new Vector3(random() + random() - 1, (random() + random() - 1) * 0.85, random() + random() - 1).multiplyScalar(loose * 1.5))
    return { at: at.toArray() as unknown as At, size: 0.09 + 0.2 * reach ** 0.85 * (0.65 + random() * 0.7), thick: (1 - far) ** 1.1 * 0.94 + 0.06 }
  })
}

/** Water that runs off the hind edge of the flukes, and the spray where it falls. */
function pouring(random: () => number, count: number): Puff[] {
  return Array.from({ length: count }, (_, i): Puff => {
    const k = (i + random()) / count * 2 - 1
    const fall = random() ** 0.7
    const turn = -70 * RAD
    const [x, z] = [-0.55 - 0.3 * Math.abs(k) + (random() - 0.5) * 0.25, k * 1.75]
    return { at: [TAIL[0] + x * Math.cos(turn) + z * Math.sin(turn), 0.1 + (2.9 - Math.abs(k) * 0.3) * (1 - fall), TAIL[1] - x * Math.sin(turn) + z * Math.cos(turn)], size: 0.1 + fall * 0.2, thick: 0.3 + 0.3 * random() }
  })
}

export function whales({ to, detail }: Work) {
  const fine = detail.mouldings
  const s = new Solid(fine ? 8 : 5)
  const random = chance(61)
  WHALES.forEach((whale, i) => {
    body(s, whale, fine ? 150 : 72, fine ? 56 : 26)
    blowhole(s, whale, fine)
    if (!i) eye(s, whale, fine)
  })
  tail(s, fine)
  s.raise(to, 'own whales')
  const breath = WHALES.flatMap((whale) => (whale.blow ? blow(whale, fine ? 120 : 56, random) : []))
  to.add(puffs([...breath, ...pouring(random, fine ? 70 : 30)], random), { name: 'blow', frame: 'building', finish: 'blow' })
}
