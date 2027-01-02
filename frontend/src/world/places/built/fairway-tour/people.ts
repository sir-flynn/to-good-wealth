import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Body, type Dress, figure, speck, type Joint, type Pose, type Tone } from './body'
import { turf } from './links'
import { NEXT_PIN, PIN, TERRACE } from './measures'
import { seats } from './stand'

// Everybody who is about this evening: the player and three friends on the green, caddies, a pair still walking in, and all who look on.

/** A carry bag on its two thin legs, with its clubs and a towel. */
function bag(sides: number): Body {
  const body = new Body(sides)
  const at = (h: number, out = 0, aside = 0): Joint => [aside, 0.06 + h * 0.9 + out * 0.36, -0.3 + h * 0.42 - out]
  body.tube([at(0), at(0.02), at(0.5), at(0.94), at(0.97)], [0.06, 0.12, 0.125, 0.135, 0.12], '#20324c')
  body.tube([at(0.16, -0.12), at(0.2, -0.13), at(0.52, -0.13), at(0.56, -0.11)], [0.03, 0.085, 0.085, 0.03], '#e5e1d5', 0.6)
  body.tube([at(0.93), at(0.98)], [0.142, 0.142], '#b9402f')
  for (const side of [-1, 1]) body.tube([at(0.82, 0.06), [side * 0.26, 0, 0.42]], [0.012, 0.01], '#c9c9c4')
  const clubs = ['#b6b9bc', '#24262b', '#9aa0a5', '#7c2a25', '#aeb2b6', '#23272d', '#c2c4c6']
  clubs.forEach((tone, i) => {
    const [x, z] = [Math.cos(i * 2.4) * 0.075, Math.sin(i * 2.4) * 0.06]
    const long = 1.14 + (i % 3) * 0.07
    const [foot, tip] = [at(0.95, z, x), at(long, z, x * 1.25)]
    body.tube([foot, tip], [0.008, 0.008], '#a9acae')
    if (i % 3 === 1) body.ball([tip[0], tip[1] + 0.02, tip[2] + 0.02], [0.055, 0.05, 0.07], tone)
    else body.tube([[tip[0] - 0.01, tip[1], tip[2]], [tip[0] + 0.07, tip[1] + 0.035, tip[2] + 0.01]], [0.016, 0.03], tone, 0.35, [0, 1, 0])
  })
  body.tube([at(0.9, -0.1, 0.1), at(0.72, -0.12, 0.14), at(0.5, -0.14, 0.15)], [0.05, 0.07, 0.075], '#e9e5da', 0.2)
  return body
}

const WARM = ['#2f4363', '#7d2f35', '#d9d2c0', '#4f6b52', '#8c97a3', '#8f6a4a', '#3b3f47', '#a9a07e', '#52708f', '#c7bda6', '#e6e2d6', '#6a3d52']
const LEGS = ['#3a3d45', '#7c7159', '#2c3a52', '#a89c80']
const SKINS = ['#d3a484', '#c08c6a', '#8c5d42', '#dcb394']
const HAIR = ['#4a3526', '#1f1a18', '#6b4a2e', '#b9b4ac']

/** How they stand and sit who look on. */
const STANDS: readonly Pose[] = [
  {}, { left: [0.1, 1.1, 0.2], right: [-0.12, 1.14, 0.19], turn: 0.3 }, { left: [0.23, 0.95, 0.02], right: [-0.05, 1.5, 0.2], feet: [[0.15, 0.07, 0.02], [-0.14, 0.07, 0.03]] },
  { left: [0.2, 0.96, -0.12], right: [-0.2, 0.98, -0.12], turn: -0.4 }, { left: [0.15, 0.98, 0.17], right: [-0.27, 0.87, 0.06], feet: [[0.17, 0.07, 0.1], [-0.11, 0.07, -0.05]], twist: 0.25 }, { left: [0.08, 1.58, 0.17], right: [-0.08, 1.58, 0.17] },
]
const SITS: readonly Pose[] = [
  { hip: [0.12, -0.1], lean: 0.22, feet: [[0.14, 0.07, 0.46], [-0.13, 0.07, 0.5]], left: [0.12, 0.5, 0.28], right: [-0.12, 0.5, 0.3] },
  { hip: [0.12, -0.1], lean: -0.34, feet: [[0.1, 0.07, 0.66], [-0.1, 0.07, 0.6]], left: [0.3, 0.05, -0.42], right: [-0.3, 0.05, -0.42] },
  { hip: [0.12, -0.05], lean: 0.14, feet: [[-0.16, 0.07, 0.3], [0.16, 0.08, 0.34]], left: [0.2, 0.3, 0.22], right: [-0.2, 0.3, 0.22], turn: 0.5 },
  { hip: [0.12, -0.1], lean: 0.05, feet: [[0.16, 0.07, 0.4], [-0.06, 0.07, 0.66]], left: [0.14, 0.46, 0.22], right: [-0.3, 0.06, -0.24], turn: -0.5 },
]
/** On a seat, its height being nought. */
const SEATED: readonly Pose[] = [
  { hip: [0.13, 0], lean: 0.12, feet: [[0.12, -0.35, 0.42], [-0.12, -0.35, 0.44]], left: [0.12, 0.22, 0.3], right: [-0.12, 0.22, 0.3] },
  { hip: [0.13, 0], lean: 0.05, feet: [[0.15, -0.35, 0.4], [-0.12, -0.35, 0.46]], left: [0.05, 0.42, 0.24], right: [-0.05, 0.42, 0.24], turn: 0.3 },
]

export function people(work: Work) {
  const { to, at, detail, whole } = work
  const fine = detail.corners ? 12 : whole ? 9 : detail.shadows ? 7 : 5
  const about = { frame: 'building', finish: 'dressed', casts: true, receives: true } as const
  const one = (name: string, body: Body, [u, v]: Spot, turn: number) => to.crowd(to.shape(name, body.shape), [{ at: [u, turf(u, v) + 0.02, v], turn }], { ...about, name: `own ${name}` })
  const [pu, pv] = PIN
  /** Which way to face from one spot to another. */
  const towards = ([a, b]: Spot, [c, d]: Spot) => Math.atan2(c - a, d - b)
  const plain = !whole

  // one putts, one crouches behind and reads the line, one cannot look, and a caddie holds the flag
  const ball: Spot = [pu - 4.4, pv + 1.5]
  const line = towards(ball, PIN)
  const putter = figure(fine, { top: '#b8433a', legs: '#d8d0bc', cap: '#ece8dc', trim: '#ece8dc' }, { hip: [0.87, -0.13], lean: 0.62, left: [0.035, 0.74, 0.36], right: [-0.03, 0.66, 0.38], feet: [[0.17, 0.07, 0.03], [-0.17, 0.07, 0.03]], bow: 0.35 }, plain)
  putter.tube([[0.03, 0.86, 0.34], [0.01, 0.6, 0.4]], [0.015, 0.013], '#23262b', 1, [1, 0, 0], 0, 5)
  putter.tube([[0.01, 0.6, 0.4], [0, 0.03, 0.53]], [0.007, 0.006], '#a9adb0', 1, [1, 0, 0], 0, 5)
  putter.tube([[-0.05, 0.022, 0.53], [0.06, 0.022, 0.53]], [0.018, 0.018], '#55595d', 1, [0, 1, 0], 0, 5)
  putter.ball([0.09, 0.022, 0.53], [0.022, 0.022, 0.022], '#f4f2ea', 0, Math.PI, 6)
  // they stand beside the line, with their left side towards the hole
  one('who putts', putter, [ball[0] - Math.cos(line) * 0.53, ball[1] + Math.sin(line) * 0.53], line + Math.PI / 2)
  const behind: Spot = [ball[0] - Math.sin(line) * 3.4, ball[1] - Math.cos(line) * 3.4]
  const reader = figure(fine, { top: '#3f6a8c', legs: '#39404c', cap: '#22344f', skin: '#8c5d42', hair: '#1f1a18', trim: '#d9d2c0' }, { hip: [0.34, -0.2], lean: 0.42, feet: [[0.15, 0.07, 0.14], [-0.13, 0.15, -0.14]], left: [0.2, 0.52, 0.3], right: [-0.05, 0.56, 0.36], bow: -0.35 }, plain)
  one('who reads the line', reader, behind, line)
  one('who cannot look', figure(fine, { top: '#5f7f5a', legs: '#8b8069', cap: '#3a2f2a', skin: '#dcb394', hair: '#6e3f22', jacket: true }, { left: [0.055, 1.6, 0.15], right: [-0.055, 1.6, 0.15], bow: 0.25, feet: [[0.14, 0.07, 0.02], [-0.14, 0.07, 0.0]] }, plain), [pu + 1.2, pv + 4.4], towards([pu + 1.2, pv + 4.4], ball))
  const holder = figure(fine, { top: '#e7e3d8', legs: '#2f3b52', cap: '#c9a23e', hair: '#8c8680', trim: '#2c4a3a', jacket: true }, { left: [0.44, 1.22, 0.18], right: [-0.24, 0.87, 0.06], turn: 0.25, feet: [[0.14, 0.07, 0.06], [-0.12, 0.07, -0.05]] }, plain)
  const facing = towards(PIN, ball)
  one('who holds the flag', holder, [pu - Math.cos(facing) * 0.44 - Math.sin(facing) * 0.18, pv + Math.sin(facing) * 0.44 - Math.cos(facing) * 0.18], facing)
  one('who waits', figure(fine, { top: '#dcb64f', legs: '#2f3b52', hair: '#5d3f26', trim: '#f0ece0' }, { left: [0.06, 1.0, 0.2], right: [-0.05, 0.95, 0.21], lean: 0.05, turn: -0.2 }, plain), [pu + 3.4, pv - 2.2], towards([pu + 3.4, pv - 2.2], ball))
  const caddie: Spot = [-65, 36]
  one('caddie', figure(fine, { top: '#4c5d78', legs: '#2b2e35', cap: '#2c4a3a', jacket: true }, { left: [0.24, 0.98, 0.14], right: [-0.14, 1.02, 0.2], twist: 0.15 }, plain), caddie, towards(caddie, PIN))
  one('bag', bag(whole ? Math.min(9, fine) : 5), [caddie[0] + 0.55, caddie[1] + 0.9], 2.2)

  // the last pair, who have crossed the bridge and walk in over the shared fairway
  const stride: Pose = { hip: [0.92, 0], lean: 0.05, feet: [[0.09, 0.07, 0.3], [-0.08, 0.15, -0.32]], left: [0.23, 0.9, -0.2], right: [-0.23, 0.96, 0.26], twist: -0.12 }
  const way = towards([-214, 46], [-60, 46])
  one('who walks in', figure(fine, { top: '#d9d2c0', legs: '#2c3a52', cap: '#7d2f35', trim: '#7d2f35' }, stride, plain), [-226, 45], way + 0.08)
  const carrier = figure(fine, { top: '#3d5a4c', legs: '#4a463c', hair: '#4a3526', jacket: true }, { ...stride, lean: 0.13, feet: [[0.09, 0.15, -0.3], [-0.08, 0.07, 0.3]], left: [0.2, 1.24, 0.18], right: [-0.23, 0.92, -0.16], twist: 0.1 }, plain)
  carrier.tube([[0.34, 0.84, -0.24], [0.32, 0.86, -0.24], [0.02, 1.02, -0.27], [-0.3, 1.16, -0.3], [-0.32, 1.17, -0.3]], [0.05, 0.115, 0.12, 0.13, 0.1], '#8c2f2a', 1, [0, 1, 0])
  for (let i = 0; i < 5; i++) carrier.tube([[-0.3, 1.15 + i * 0.02, -0.33 + i * 0.03], [-0.56 - (i % 2) * 0.06, 1.24 + i * 0.025, -0.35 + i * 0.035]], [0.009, 0.014], i % 2 ? '#24262b' : '#b6b9bc', 1, [0, 1, 0], 0, 4)
  one('who carries', carrier, [-227.5, 43.4], way - 0.05)
  if (whole) { // and two who line up a putt on the green beyond the burn
    const [nu, nv] = NEXT_PIN
    one('who aims', putter, [nu - 3.2, nv + 3.5], towards([nu - 3.2, nv + 3.5], NEXT_PIN) + Math.PI / 2)
    one('who stands by', figure(fine, { top: '#52708f', legs: '#a89c80', cap: '#ece8dc' }, { left: [0.12, 0.98, 0.14] }), [nu + 1.6, nv + 2.2], -1)
  }

  lookOn(work, towards, at)
  if (!whole) return
  dog(work, [-18.6, 47.6], -1.2, '#7a5230')
  dog(work, [-43, 75.7], 2.8, '#26221f')
}

/** Those who look on: in rows along the rails, on the bank below the terrace, on its steps, and in the stand. */
function lookOn(work: Work, towards: (from: Spot, to: Spot) => number, at: Work['at']) {
  const { to, detail, whole } = work
  const random = chance(1873)
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]
  /** How full it is: everybody at High, and on the smallest screens one in three, of the simplest shape. */
  const full = detail.corners ? 1 : whole ? 0.62 : detail.shadows ? 0.6 : 0.36
  const SORTS = detail.corners ? 12 : whole ? 8 : 6
  const crowds = new Map<string, Stand[]>()
  const put = (kind: 'stands' | 'sits' | 'seated', u: number, y: number, v: number, turn: number) => {
    const key = `${kind} ${Math.floor(random() * (kind === 'stands' ? SORTS : Math.ceil(SORTS / 2)))}`
    crowds.set(key, [...(crowds.get(key) ?? []), { at: [u, y, v], turn: turn + (random() - 0.5) * (kind === 'sits' ? 1.3 : 0.5), size: 0.91 + random() * 0.13 }])
  }
  const along = (many: number, [u0, v0]: Spot, [u1, v1]: Spot, rows: number, [ru, rv]: Spot) => {
    for (let i = 0; i < many * full; i++) {
      const t = random()
      const row = Math.floor(random() ** 1.6 * rows)
      const [u, v] = [u0 + (u1 - u0) * t + ru * row * 0.75 + random() * 0.3, v0 + (v1 - v0) * t + rv * row * 0.75 + random() * 0.3]
      put('stands', u, Math.max(turf(Math.min(u, TERRACE - 0.1), Math.min(v, 76.5)), at(u, v)), v, towards([u, v], GREENWARDS))
    }
  }
  along(44, [-16.9, 49], [-16.9, 74], 3, [1, 0]) // along the rails in the east and the south
  along(88, [-18, 75.3], [-95, 75.3], 2, [0, 1])
  along(22, [-98, 75.3], [-186, 75.3], 1, [0, 1])
  along(34, [-97, -25.8], [-188, -33.8], 2, [0, -1]) // and north of the fairway
  along(12, [-69.6, -17], [-69.6, 1], 1, [1, 0]) // behind the first tee
  for (let i = 0; i < 20 * full; i++) { // on the terrace
    const [u, v] = [-15.9 + random() * 1.2, -18 + random() * 37]
    put('stands', u, 0.07, v, towards([u, v], GREENWARDS))
  }
  for (let i = 0; i < 62 * full; i++) { // sitting on the bank, and on both ends of the steps
    const row = Math.floor(random() * 3)
    const [u, v] = [-19 - row * 1.35 - random() * 0.4, random() < 0.8 ? -6.5 + random() * 31 : -19 + random() * 7]
    put('sits', u, turf(u, v) + 0.02, v, towards([u, v], GREENWARDS))
  }
  const low = turf(TERRACE - 4.4, -9.4)
  const n = Math.round(-low / 0.15)
  for (const [i, v] of [[2, -8.75], [2, -10.05], [5, -8.7], [6, -10.1], [9, -8.8]].slice(0, Math.ceil(5 * full))) put('seated', TERRACE - 0.16 - i * 0.4 - 0.1, 0.07 + low * (i + 1) / n + 0.02, v, -1.4)
  for (const [u, y, v, turn] of seats(at, random, full)) put('seated', u, y, v, turn)

  for (const [key, list] of crowds) {
    const [kind, number] = key.split(' ')
    const sort = Number(number)
    const dress: Dress = { top: WARM[(sort * 5 + kind.length) % WARM.length], legs: LEGS[sort % LEGS.length], cap: sort % 3 === 1 ? pick(['#e8e4d8', '#22344f', '#7d2f35', '#c8b88e']) : undefined, skin: SKINS[sort % SKINS.length], hair: pick(HAIR), shoes: sort % 2 ? '#4a4038' : '#d9d5c9', jacket: sort % 2 === 0, skirt: kind === 'stands' && sort % 5 === 4 }
    const pose = (kind === 'stands' ? STANDS : kind === 'sits' ? SITS : SEATED)
    to.crowd(to.shape(`looks on ${key}`, (whole ? figure(5, dress, pose[sort % pose.length], true) : speck(dress, pose[sort % pose.length])).shape), list, { name: 'own onlookers', frame: 'building', finish: 'dressed', casts: whole, receives: true })
  }
}
/** What everybody looks at. */
const GREENWARDS: Spot = [PIN[0] - 2, PIN[1] + 1]

/** A dog that sits beside its owner. */
function dog({ to }: Work, [u, v]: Spot, turn: number, coat: Tone) {
  const body = new Body(7)
  body.tube([[0, 0.14, -0.2], [0, 0.24, -0.16], [0, 0.42, 0], [0, 0.56, 0.1], [0, 0.66, 0.12]], [0.07, 0.14, 0.12, 0.085, 0.065], coat)
  body.ball([0, 0.72, 0.16], [0.075, 0.08, 0.1], coat)
  body.tube([[0, 0.7, 0.2], [0, 0.68, 0.32]], [0.05, 0.032], coat)
  for (const side of [-1, 1]) {
    body.tube([[side * 0.07, 0.44, 0.06], [side * 0.075, 0.03, 0.14]], [0.045, 0.03], coat)
    body.tube([[side * 0.1, 0.18, -0.1], [side * 0.12, 0.04, 0.04]], [0.07, 0.035], coat)
    body.tube([[side * 0.06, 0.78, 0.12], [side * 0.1, 0.68, 0.13]], [0.02, 0.035], '#3d2a1c', 0.5)
  }
  body.tube([[0, 0.1, -0.24], [0.08, 0.05, -0.42]], [0.035, 0.015], coat)
  to.crowd(to.shape(`dog ${coat}`, body.shape), [{ at: [u, turf(u, v), v], turn }], { name: 'own dogs', frame: 'building', finish: 'dressed', casts: true, receives: true })
}
