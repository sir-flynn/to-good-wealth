import { Color, Matrix4 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { lamps } from './water'
import { off, RAD, TURN } from './measures'
import { type At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

// Fremantle as it lies along the horizon, a mile and a half to three miles of sea away: nothing here is more than a degree and a half high.
// Bearings are true ones from the boats. Hardly anything has more faces than it has dots from there.

const { sin, cos, PI, min, max, round } = Math
const [LIME, CONCRETE, CRANE, PALE] = ['#d6c7a3', '#b4b1a7', '#5f7486', '#dcdedb']

/** Between the numbers of a list, by how far along it. */
const along = (all: readonly number[], share: number) => {
  const k = min(all.length - 1.0001, max(0, share * (all.length - 1)))
  return all[Math.floor(k)] + (all[Math.floor(k) + 1] - all[Math.floor(k)]) * (k % 1)
}

/** Metres to the edge of the water at a bearing: nearest at the port, and falling away north and south in two long bays. */
const coast = (bearing: number) => 2440 + 6500 * (max(0, 77 - bearing) / 76) ** 2 + 6500 * (max(0, bearing - 102) / 74) ** 2.1
/** So far inland of the shore at a bearing. */
const inland = (bearing: number, metres: number) => off(bearing, coast(bearing) + metres)
const ridge = (b: number) => 36 + 9 * sin(b * 0.21) + 6 * sin(b * 0.63 + 1) + 3 * sin(b * 1.9)
const rise = (b: number, metres: number) => 2.2 + 3.5 * smooth(20, 110, metres) + (ridge(b) - 5) * smooth(260, 1500, metres) * (1 - 0.35 * smooth(0, 1, sin(b * 0.37 + metres / 900) * 0.5 + 0.5))

/** Turns what has been drawn about nought towards a bearing, and sets it down. */
const facing = ([u, v]: Spot, y: number, bearing: number) => new Matrix4().makeTranslation(u, y, v).multiply(new Matrix4().makeRotationY(-(bearing - 90 + TURN) * RAD))

function land(s: Solid, whole: boolean) {
  const rows = [0, 26, 60, 130, 300, 650, 1100, 1700, 2600]
  const [from, to] = [3, 171]
  const shade = ['#cfc19c', '#dccfab', '#a9a685', '#7f8670', '#7d846c', '#7c836d', '#7a826d', '#788170', '#76806f']
  s.skin('shore', whole ? 168 : 84, rows.length - 1, (a, t) => {
    const [b, m] = [from + (to - from) * a, along(rows, t)]
    const [u, v] = inland(b, m)
    return [u, rise(b, m) - 3.4 * (1 - smooth(0, 20, m)), v]
  }, (_, j) => shade[j], { flip: true, metres: () => [0, 99] })
}

/** A crane that lifts boxes out of ships: a portal on four legs, a boom far out over the water, a frame that holds it by its stays. */
function crane(s: Solid, at: Spot, colour: string, up: boolean, fine: boolean) {
  s.place = facing(at, 3, 158) // x runs out over the water
  const beam = (a: At, b: At, r: number) => s.pipe('shore', [a, b], r, colour, 4)
  for (const z of [-11, 11]) {
    for (const x of [0, -30]) beam([x, 0, z], [x * 0.94 - 0.5, 44, z * 0.9], 1.15)
    beam([0, 15, z], [-30, 15, z], 0.9)
    if (fine) beam([-30, 15, z], [0, 42, z * 0.9], 0.55)
    beam([0, 43, z * 0.5], [-4, 84, z * 0.25], 0.95) // the frame above
    beam([-28, 43, z * 0.5], [-4, 84, z * 0.25], 0.6)
  }
  for (const x of [0, -30]) for (const y of fine ? [15, 43] : [43]) beam([x, y, -11], [x, y, 11], 0.95)
  s.box('shore', [-50, 41, -3.2], [2, 45.5, 3.2], colour)
  s.box('shore', [-46, 45.5, -4.5], [-30, 52, 4.5], colour)
  const reach = (d: number, h = 0): At => (up ? [2 + d * cos(80 * RAD) - h * sin(80 * RAD), 43 + d * sin(80 * RAD) + h * cos(80 * RAD), 0] : [2 + d, 43 + h, 0])
  for (const z of [-2.2, 2.2]) s.pipe('shore', [0, 66].map((d) => { const [x, y] = reach(d); return [x, y, z] as const }), 1.35, colour, 4)
  const top: At = [-4, 84, 0]
  s.pipe('shore', [top, reach(up ? 30 : 36, 1)], 0.5, colour, 3)
  s.pipe('shore', [top, reach(up ? 50 : 62, 1)], 0.5, colour, 3)
  s.pipe('shore', [top, [-48, 46, 0]], 0.5, colour, 3)
  if (!up) s.box('shore', [20, 38.5, -2], [25, 41, 2], PALE)
  s.place = new Matrix4()
}

/** A big ship, `long` metres from end to end, with boxes on her deck or hatches and small cranes. */
function ship(s: Solid, at: Spot, heading: number, long: number, boxes: boolean, colour: string) {
  s.place = facing(at, 0, heading)
  const random = chance(round(long))
  const wide = long * 0.072
  const [half, deck] = [long / 2, long * 0.052]
  s.skin('shore', 14, 2, (a, t) => { // one side round the bow to the other
    const k = a * 2 - 1
    const x = half - 2 * half * Math.abs(k) ** 1.25
    return [x + (x > half * 0.8 ? t * long * 0.025 : 0), -1 + (deck + 1) * t, Math.sign(k) * wide * min(1, (Math.abs(k) * 4.5) ** 0.7)]
  }, (_, j) => (j ? colour : '#6b2f2b'), { flip: true })
  s.face('shore', [[-half, -1, -wide], [-half, -1, wide], [-half, deck, wide], [-half, deck, -wide]], colour)
  s.box('shore', [-half, deck - 0.6, -wide], [half * 0.72, deck, wide], '#7a4a3c', 'b')
  const house = boxes ? -half * 0.55 : -half * 0.92
  s.box('shore', [house, deck, -wide * 0.92], [house + long * 0.06, deck + long * 0.105, wide * 0.92], PALE, 'b')
  s.box('shore', [house - 1, deck + long * 0.08, -wide * 1.05], [house + long * 0.05, deck + long * 0.095, wide * 1.05], PALE)
  s.box('shore', [house - long * 0.05, deck, -4], [house - long * 0.02, deck + long * 0.12, 4], '#3e5060', 'b')
  for (let x = -half * 0.96; x < half * 0.74; x += long * 0.058) {
    if (x > house - long * 0.09 && x < house + long * 0.06) continue
    if (boxes) s.box('shore', [x, deck, -wide * 0.96], [x + long * 0.053, deck + 2.6 * (3 + Math.floor(random() * 4)), wide * 0.96], ['#8a3a34', '#3a5a7a', '#9a9c98', '#a8633a', '#47695c', '#7d3038'][Math.floor(random() * 6)], 'b')
    else if (round(x / (long * 0.058)) % 4 === 0) s.pipe('shore', [[x, deck, 0], [x, deck + long * 0.075, 0], [x + long * 0.07, deck + long * 0.085, 0]], 0.9, '#c9b98e', 4)
  }
  s.place = new Matrix4()
}

/** A bank of rough pale stone in the sea, from spot to spot, and a small iron tower at its end. */
function mole(s: Solid, line: readonly Spot[], colour: string, fine: boolean) {
  const random = chance(5)
  const high = Array.from({ length: 60 }, () => random())
  const steps = (line.length - 1) * (fine ? 16 : 6)
  const at = (a: number): readonly [Spot, Spot] => {
    const k = min(line.length - 1.0001, a * (line.length - 1))
    const [[u0, v0], [u1, v1]] = [line[Math.floor(k)], line[Math.floor(k) + 1]]
    const [f, l] = [k % 1, Math.hypot(u1 - u0, v1 - v0)]
    return [[u0 + (u1 - u0) * f, v0 + (v1 - v0) * f], [-(v1 - v0) / l, (u1 - u0) / l]]
  }
  s.skin('shore', steps, 4, (a, t) => {
    const [[u, v], [p, q]] = at(a)
    const [out, y] = [along([-15, -6, 0, 6, 15], t), along([-1.5, 3.4, 4.6, 3.6, -1.5], t)]
    const rough = along(high, a * 7.3 % 1)
    return [u + p * out, y + rough * 1.5 * sin(t * PI), v + q * out]
  }, (i, j) => (j === 2 ? '#c2b594' : (i + j) % 3 ? LIME : '#bfae8a'), { metres: () => [0, 55] })
  const [u, v] = line[line.length - 1]
  s.lathe('shore', [u, v], [[13, -1.5], [9, 4.8], [0, 5.2]], LIME, 10)
  s.lathe('shore', [u, v], [[3.4, 4.6], [3.3, 6], [0, 6]], PALE, 10)
  s.lathe('shore', [u, v], [[2.3, 6], [1.75, 12], [2.5, 12.3], [2.5, 12.7], [0, 12.7]], colour, 10)
  s.lathe('shore', [u, v], [[1.3, 12.7], [1.3, 14.4], [1.6, 14.5], [0, 15.9]], colour, 8)
}

/** The maritime museum: two pale shells of metal side by side, like a boat turned over and cut along its keel. */
function museum(s: Solid) {
  s.place = facing(off(115, 2500), 2, 62)
  s.box('shore', [-46, 0, -20], [40, 3, 20], CONCRETE, 'b')
  for (const [side, high, long] of [[-1, 20, 44], [1, 16, 37]] as const) s.skin('shore', 14, 7, (a, t) => {
    const x = (a * 2 - 1) * long
    const end = 1 - 0.2 * (a * 2 - 1) ** 2 - 0.3 * Math.abs(a * 2 - 1) ** 5 - 0.28 * (1 - a)
    return [x, 2.5 + high * end * sin(t * PI / 2), side * (1.5 + (1 - t ** 2.2) * 15 * (0.4 + 0.6 * end))]
  }, (_, j) => (j > 5 ? '#e4e6e4' : '#c3c9cb'), { flip: side < 0 })
  s.place = new Matrix4()
}

/** The Round House: a squat drum of limestone with twelve sides, on its bluff above a small beach. */
function roundHouse(s: Solid) {
  const [u, v] = off(116, 2780)
  s.lathe('shore', [u, v], [[88, 1], [70, 7], [56, 12.5], [0, 13]], '#c4b38c', 18)
  s.lathe('shore', [u, v], [[15, 12.5], [14.6, 20.6], [13.6, 20.6], [13.6, 18]], '#dccdaa', 12)
  s.box('shore', [u - 10, 13, v + 20], [u + 2, 18, v + 34], '#d8cbb0', 'b')
  s.pipe('shore', [[u + 20, 13, v - 16], [u + 20, 33, v - 16]], 0.5, PALE, 4) // the mast of the time ball
}

const box = () => {
  const s = new Solid()
  s.box('shore', [-0.5, 0, -0.5], [0.5, 1, 0.5], '#ffffff', 'b', '#c9c9c9')
  return s
}
/** Walls and a hipped roof, to be tinted together. */
const house = (roof: string) => {
  const s = new Solid()
  s.box('shore', [-0.5, -0.4, -0.5], [0.5, 0.62, 0.5], '#ffffff', 'bt')
  const [e, r]: [At[], At[]] = [[[-0.55, 0.6, -0.55], [0.55, 0.6, -0.55], [0.55, 0.6, 0.55], [-0.55, 0.6, 0.55]], [[-0.25, 1, 0], [0.25, 1, 0]]]
  s.face('shore', [e[3], e[2], r[1], r[0]], roof)
  s.face('shore', [e[1], e[0], r[0], r[1]], roof)
  s.face('shore', [e[2], e[1], r[1]], roof)
  s.face('shore', [e[0], e[3], r[0]], roof)
  return s
}
/** A Norfolk pine: flat tiers, one above the other, like a dark arrow. */
const pine = (fine: boolean) => {
  const s = new Solid()
  s.lathe('shore', [0, 0], [[0.016, 0], [0.01, 0.3]], '#5a4a3a', 4)
  const tiers = fine ? 6 : 3
  for (let i = 0; i < tiers; i++) {
    const y = 0.14 + i * 0.84 / tiers
    s.lathe('shore', [0, 0], [[0.17 * (1 - i / tiers) + 0.025, y], [0.015, y + 1.12 / tiers]], '#33452f', fine ? 7 : 5)
  }
  return s
}

function town({ to, whole }: Work) {
  const random = chance(1829)
  const between = (a: number, b: number) => a + (b - a) * random()
  const tint = (all: readonly string[], dark = 1) => new Color(all[Math.floor(random() * all.length)]).multiplyScalar(dark * between(0.88, 1.06))
  const turn = (bearing: number) => -(bearing - 90 + TURN) * RAD
  const about = { frame: 'building', casts: false, receives: false } as const
  const crowd = (key: string, make: () => Solid, stands: Stand[]) => {
    const s = make()
    s.raiseCrowd(to, `shore ${key}`, stands, about)
  }
  // rows of houses along streets that follow the shore: thick about the old port, thin along the beaches
  const [tin, tile, blocks, pines]: Stand[][] = [[], [], [], []]
  const many = whole ? 620 : 230
  for (let i = 0; i < many; i++) {
    const old = i % 5 < 3
    const b = old ? between(108.5, 128) : i % 2 ? between(26, 72) : between(128, 152)
    const row = Math.floor(random() ** 1.3 * (old ? 15 : 9))
    const metres = (old ? 250 : 150) + row * 62 + between(-6, 6)
    const [u, v] = inland(b, metres)
    const size = old ? [between(13, 30), between(8.5, 15), between(11, 17)] as const : [between(12, 19), between(7, 10.5), between(10, 14)] as const
    const stand = { at: [u, rise(b, metres), v] as const, turn: turn(b + 90 + between(-4, 4)), size, colour: tint(['#e2d6ba', '#d9cfbd', '#e6e0d2', '#cdb99a', '#c98f6c', '#e8e2d6']) }
    ;(random() < (old ? 0.72 : 0.35) ? tin : tile).push(stand)
  }
  // a few taller ones, of flats and offices, and sheds on the quays
  for (const [b, metres, wide, high, deep, colour] of [[109.6, 120, 34, 37, 16, '#d9d4c6'], [109.6, 120, 9, 54, 9, '#e2ddd0'], [121.5, 520, 30, 30, 18, '#cfc6b4'], [118.2, 820, 12, 36, 12, '#e6dfcd'], [113.2, 1180, 150, 21, 16, '#d8c9a4'],
    [66, 260, 26, 34, 18, '#d5d0c4'], [49, 330, 24, 40, 18, '#dcd6c8'], [44, 420, 30, 32, 16, '#cfc8ba'], [135, 420, 28, 27, 18, '#d8d0c0'], [34, 380, 26, 30, 16, '#dad4c6']] as const) {
    const [u, v] = inland(b, metres)
    blocks.push({ at: [u, rise(b, metres) - 1, v], turn: turn(b + 84), size: [wide, high, deep], colour: new Color(colour) })
  }
  for (let i = 0; i < (whole ? 15 : 9); i++) {
    const [u, v] = off(100 + i * 0.95, 2330 + i * 14 + (i % 3) * 70)
    tin.push({ at: [u, 3, v], turn: turn(64), size: [between(46, 96), between(11, 16), between(26, 34)], colour: tint(['#d6d1c2', '#c2c9c9', '#dccfae', '#b08f78']) })
  }
  // boxes in stacks under the cranes, as long as a row of lorries and up to five high
  const paints = ['#8a3a34', '#7d3038', '#3a5a7a', '#31506e', '#9a9c98', '#b8b6ae', '#a8633a', '#47695c']
  for (let i = 0; i < (whole ? 230 : 90); i++) {
    const b = between(74, 96.5)
    const [u, v] = off(b, 2420 + Math.floor(random() * 6) * 34 - (b - 85) * 3)
    blocks.push({ at: [u, 3, v], turn: turn(68), size: [between(12, 38), 2.6 * (1 + Math.floor(random() * 5)), 12.2], colour: tint(paints) })
  }
  for (let i = 0; i < (whole ? 74 : 34); i++) {
    const b = i % 3 ? between(111.5, 127) : between(30, 66)
    const metres = i % 3 === 1 ? between(120, 260) : between(150, 900)
    const [u, v] = inland(b, metres)
    const high = between(22, 32)
    pines.push({ at: [u, rise(b, metres), v], turn: random() * 6, size: [high * 0.95, high, high * 0.95], colour: new Color(0xffffff).multiplyScalar(between(0.75, 1.15)) })
  }
  crowd('boxes', box, blocks)
  crowd('tin roofs', () => house('#8f9797'), tin)
  crowd('tiled roofs', () => house('#a5573c'), tile)
  crowd('pines', () => pine(whole), pines)
}

/** Others who race to windward far off, in pairs: a dark or a white sliver and two sails, laid over like ours. */
function fleet({ to, whole }: Work) {
  const s = new Solid(4)
  const heel = new Matrix4().makeRotationX(-20 * RAD)
  s.place = heel
  const curve = (x0: number, x1: number, high: number, foot: number): ((u: number, v: number) => At) => (u, v) => [x0 + (x1 - x0) * v - foot * (1 - v * 0.97) * u, foot === 7.4 ? 2.2 + high * v : 1.5 + high * v, -(0.2 + v * 0.2) * foot * (1 - v) * u - sin(PI * u) * foot * (1 - v * 0.9) * 0.1]
  s.skin('shore', 4, 6, curve(11.1 - 9.7, 10.8 - 9.7, 22.3, 7.4), '#f6f1e6')
  s.skin('shore', 4, 6, curve(18.7 - 9.7, 11.3 - 9.7, 17.7, 10), '#ece7da')
  for (const side of [1, -1]) s.skin('shore', 8, 1, (a, t) => { const x = -9.7 + 19.4 * a; return [x + (a < 0.2 ? 2 * (1 - t) : a > 0.85 ? -2.6 * (1 - t) : 0), -0.6 + 1.9 * t, side * 1.8 * (t * 0.5 + 0.5) * max(0.02, a < 0.46 ? 0.5 + a : 1 - ((a - 0.46) / 0.54) ** 2.2)] }, '#ffffff', { flip: side < 0 })
  s.pipe('shore', [[1.4, 1, 0], [1.1, 24.6, 0]], 0.12, '#c9cccc', 3)
  s.place = new Matrix4()
  const stands: Stand[] = []
  for (const [b, d, course] of [[344, 620, 184], [346.5, 665, 184], [3, 980, 186], [5, 1040, 185], [17, 1390, 276], [20, 1330, 275], [29, 1180, 184], ...(whole ? [[31, 1260, 184], [62, 1500, 186]] : [])]) {
    const [u, v] = off(b, d)
    stands.push({ at: [u, -0.1, v], turn: -(course - 90 + TURN) * RAD })
  }
  s.raiseCrowd(to, 'shore sails', stands, { casts: false })
}

/** Dots of light: on the cranes and quays, at the ends of the moles, and in the town. */
function lights({ to, whole }: Work, cranes: readonly Spot[]) {
  const random = chance(99)
  const [position, puff, color, index]: number[][] = [[], [], [], []]
  const dot = ([x, y, z]: At, size: number, hex: string) => {
    const { r, g, b } = new Color(hex)
    const first = position.length / 3
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(x, y, z)
      puff.push(p, q, size, 0)
      color.push(r, g, b)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  for (const [u, v] of cranes) {
    dot([u, 88, v], 4, '#ff3a22')
    for (const y of [20, 47]) dot([u + 6, y, v + 4], 5, '#ffc67a')
  }
  for (let b = 74; b < 98; b += whole ? 1.1 : 2.2) {
    const [u, v] = off(b, 2400)
    dot([u, 26, v], 4.5, '#ffc67a')
  }
  for (const lamp of lamps()) dot(lamp, 0.4, '#ffe9c8')
  const ends: readonly (readonly [Spot, string])[] = [[off(130, 1400), '#ff4a30'], [off(130.5, 2000), '#3dff8c']]
  for (const [[u, v], colour] of ends) dot([u, 15, v], 9, colour)
  for (let i = 0; i < (whole ? 150 : 60); i++) {
    const old = i % 3 > 0
    const b = old ? 101 + random() * 27 : 24 + random() * 126
    const metres = 60 + random() ** 1.6 * 1300
    const [u, v] = inland(b, metres)
    dot([u, rise(b, metres) + 7, v], 2 + random() * 2, random() < 0.8 ? '#ffb565' : '#ffe2bc')
  }
  to.add(shapeOf({ position: values(position, 3), puff: values(puff, 4), color: values(color, 3) }, index), { name: 'far lights', frame: 'building', finish: 'sparks' })
}

export function shore(work: Work) {
  const { to, whole } = work
  const s = new Solid(6)
  land(s, whole)
  // the quay of the container port, and the cranes on it in two groups: some with their booms up
  const quay = [off(73, 2330), off(97, 2290), off(97, 2760), off(73, 2760)]
  s.prism('shore', quay.reverse(), -1, 3.2, CONCRETE, { top: '#a7a49b' })
  const cranes: Spot[] = []
  for (const [b, up] of [[76.4, 1], [78.3, 1], [80.3, 0], [82.1, 0], [88.6, 1], [90.8, 0], [93, 1]] as const) {
    const at = off(b, 2350 + (b - 74) * -1.5)
    cranes.push(at)
    crane(s, at, b > 85 ? CRANE : PALE, up === 1, whole)
  }
  ship(s, off(84.8, 2290), 66, 236, true, '#2d3f55')
  mole(s, [off(99, 2280), off(104, 1990), off(114, 1640), off(130, 1400)], '#b4372c', whole)
  mole(s, [off(121, 2790), off(125, 2420), off(130.5, 2000)], '#2f7a4f', whole)
  museum(s)
  roundHouse(s)
  // ships that wait, the towers of the city a long way inland, and the island that lies out to sea
  ship(s, off(338, 4700), 222, 200, false, '#5d2f2c')
  ship(s, off(356, 5600), 226, 225, true, '#2f4a3e')
  if (whole) ship(s, off(8, 5100), 218, 190, false, '#33414e')
  const random = chance(6)
  for (let i = 0; i < 15; i++) {
    const [u, v] = off(51.6 + i * 0.2 + random() * 0.1, 16_800)
    const [w, h] = [18 + random() * 16, 70 + 150 * random() ** 1.4 * sin((i + 1) / 16 * PI)]
    s.box('shore', [u - w, 0, v - w], [u + w, 25 + h, v + w], '#7f8c9c', 'b')
  }
  s.skin('shore', 30, 2, (a, t) => {
    const [u, v] = off(279 + 17 * a, 16_500 + t * 1500)
    return [u, t ? (14 + 16 * sin(a * 9) ** 2 + 9 * sin(a * 23 + 1)) * sin(a * PI) ** 0.5 + 2 : -1, v]
  }, (_, j) => (j ? '#8b8f7c' : '#d9ccab'), { flip: true })
  const [lu, lv] = off(286, 16_900)
  s.lathe('shore', [lu, lv], [[7, 28], [5, 68], [6, 70], [3, 76], [0, 78]], '#f0ece2', 6)
  s.raise(to, 'shore', { casts: false, receives: false })
  town(work)
  fleet(work)
  lights(work, cranes)
}
