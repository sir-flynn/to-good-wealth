import { Vector3 } from 'three'
import { Clay, stand } from './Clay'
import { bent } from './ground'
import type { Grove } from './grove'
import { ARCH, beyond, GATE, GIANT, inHall, PLANK, WALK, WALK_WIDE } from './measures'

const [DARK, PLANKS] = ['#7b7066', [PLANK, '#a59a8d', '#8e8377', '#978a7b']]
const HIGH = 0.4

/** Planks over the wet ground by the creek, and a rail on the side of the water. */
function boardwalk({ floor, share, random: chance, work: { to } }: Grove) {
  const random = chance(51)
  const wood = new Clay(share.solid)
  const wide = share.fine ? 0.155 : 0.31
  const long = 22
  const line = bent(WALK, 88)
  const at = (along: number) => {
    const t = Math.min(0.9999, Math.max(0, along / long)) * 88
    const i = Math.min(87, Math.floor(t))
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    return { u: a + (c - a) * (t - i), v: b + (d - b) * (t - i), turn: Math.atan2(c - a, d - b) }
  }
  // as level as a floor, and a slope of planks at either end
  const level = Math.max(...Array.from({ length: 12 }, (_, i) => { const { u, v } = at(i * 2); return floor(u, v) })) * 0.5 + Array.from({ length: 12 }, (_, i) => { const { u, v } = at(i * 2); return floor(u, v) }).reduce((a, b) => a + b) / 24
  const top = (along: number) => { const { u, v } = at(along); const s = Math.min(1, along / 2.4, (long - along) / 2.4); return floor(u, v) * (1 - s) + level * s + 0.06 + (HIGH - 0.06) * s }
  wood.coat = (_, __, p) => [0.18 + 0.12 * Math.sin(p.x * 3), 2]
  const count = Math.round(long / wide)
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) * wide
    const { u, v, turn } = at(along)
    const half = WALK_WIDE / 2 + (random() - 0.5) * 0.05
    wood.within(stand([u, top(along), v], turn, 1, (top(along - 0.1) - top(along + 0.1)) / 0.2, (random() - 0.5) * 0.01), () => wood.box([-half, -0.045, -wide * 0.47], [half, random() * 0.006, wide * 0.47], PLANKS[Math.floor(random() * 4)], share.fine ? '' : 'b'))
  }
  const beside = (along: number, aside: number, up: number): [number, number, number] => { const { u, v, turn } = at(along); return [u - Math.cos(turn) * aside, top(along) + up, v + Math.sin(turn) * aside] }
  for (const side of [-0.5, 0.5]) for (let i = 0; i < 10; i++) wood.tube([[...beside(i * 2.2, side, -0.11), 0.06], [...beside(i * 2.2 + 2.2, side, -0.11), 0.06]], DARK, 5, 1)
  for (let i = 0; i <= 10; i++) {
    const along = 0.1 + i * 2.18
    for (const side of [-0.62, 0.62]) {
      const [u, y, v] = beside(along, side, 0)
      const rail = side > 0
      wood.within(stand([u, 0, v], at(along).turn), () => wood.box([-0.05, floor(u, v) - 0.15, -0.05], [0.05, y + (rail ? 1 : -0.05), 0.05], DARK))
    }
    if (i < 10) for (const up of [0.52, 0.96]) wood.tube([[...beside(along, 0.62, up), up > 0.9 ? 0.045 : 0.034], [...beside(along + 2.18, 0.62, up), up > 0.9 ? 0.045 : 0.034]], up > 0.9 ? PLANK : DARK, 6, 1)
  }

  // the gate stands open. Its board says what this is with a tree cut into it, and no words
  const way = at(0).turn
  wood.within(stand([GATE[0], floor(...GATE), GATE[1]], way + Math.PI), () => {
    wood.coat = (_, __, p) => [p.y > 2.7 ? 0.62 : 0.34, 2]
    for (const x of [-1.15, 1.15]) wood.tube([[x, -0.4, 0, 0.15], [x * 1.01, 1.4, 0.02, 0.135], [x, 2.8, 0, 0.13]], '#74675a', 10, 5)
    wood.tube([[-1.75, 2.78, 0, 0.13], [0, 2.86, 0, 0.14], [1.75, 2.78, 0, 0.12]], '#74675a', 10, 6)
    wood.coat = [0, 2]
    wood.box([-0.75, 1.98, -0.04], [0.75, 2.52, 0.04], '#a8927a')
    for (const face of [0.041, -0.041]) for (const [half, y] of [[0.2, 2.1], [0.155, 2.2], [0.11, 2.3], [0.06, 2.4]]) wood.box([-half, y, Math.min(face, face * 1.35)], [half, y + 0.055, Math.max(face, face * 1.35)], '#4f3d2e')
    for (const face of [0.041, -0.041]) wood.box([-0.025, 2.03, Math.min(face, face * 1.35)], [0.025, 2.12, Math.max(face, face * 1.35)], '#4f3d2e')
    for (const x of [-0.6, 0.6]) wood.box([x - 0.012, 2.5, -0.012], [x + 0.012, 2.76, 0.012], '#2f2b28')
    wood.coat = [0.2, 2]
    wood.within(stand([-1.02, 0.12, 0.1], -1.75), () => {
      for (const y of [0.1, 0.5, 0.9]) wood.box([0, y, -0.025], [1.7, y + 0.1, 0.025], PLANK)
      for (const x of [0.05, 0.85, 1.58]) wood.box([x, 0, -0.045], [x + 0.09, 1.1, -0.022], DARK)
    })
  })
  wood.raise(to, 'boardwalk')
}

/** Split rails of cedar on leaning posts, along the edge where most feet have been. */
function fence({ floor, share, random: chance, work: { to } }: Grove) {
  const random = chance(53)
  const wood = new Clay(share.solid)
  wood.coat = (_, round) => [0.2 + 0.4 * Math.sin(round * Math.PI), 2]
  wood.lumps = [0.3, 2]
  const posts = Array.from({ length: 9 }, (_, i) => inHall(-8.5 + i * 2.6, 4 + 0.5 * Math.sin(i * 0.9)))
  posts.forEach(([u, v], i) => {
    const y = floor(u, v)
    wood.tube([[u, y - 0.3, v, 0.085], [u + (random() - 0.5) * 0.08, y + 0.98, v + (random() - 0.5) * 0.08, 0.07]], '#75685b', 5, 2)
    if (i === posts.length - 1) return
    const [a, b] = posts[i + 1]
    for (const up of [0.42, 0.82]) wood.tube([[u, y + up + random() * 0.05, v, 0.055], [(u + a) / 2, (y + floor(a, b)) / 2 + up - 0.02, (v + b) / 2, 0.065], [a, floor(a, b) + up + random() * 0.05, b, 0.05]], PLANK, 5, 4)
  })
  wood.raise(to, 'fence')
}

interface Walker { at: readonly [number, number]; way: number; size: number; coat: string; legs: string; hair: string; skin: string; pack?: string; /** One hand on the bark of the old tree, or held by a grown-up's. */ reach?: 'bark' | 'left' | 'right'; stride?: number }
/** Somebody in a rain jacket, seen mostly from behind: with a hood that lies on the shoulders, sleeves, boots, and a small pack. */
function walker(body: Clay, floor: Grove['floor'], { at: [u, v], way, size, coat, legs, hair, skin, pack, reach, stride = 0 }: Walker) {
  const child = size < 0.85
  body.coat = [0, 3]
  body.lumps = [0, 1]
  // it faces +z
  body.within(stand([u, floor(u, v), v], way, size), () => {
    const head = child ? 1.16 : 1
    body.tube([[0, 0.8, 0, 0.15], [0, 0.86, 0, 0.19], [0, 1.05, 0.005, 0.172], [0, 1.26, 0, 0.19], [0, 1.4, -0.01, 0.165], [0, 1.5, -0.01, 0.075]], coat, 14, 12)
    for (const side of [-1, 1]) {
      const step = stride * side
      body.tube([[side * 0.09, 0.88, 0, 0.098], [side * 0.095, 0.48, step * 0.5 + 0.02, 0.072], [side * 0.095, 0.12, step, 0.056]], legs, 9, 7)
      body.tube([[side * 0.095, 0.17, step - 0.01, 0.06], [side * 0.095, 0.06, step - 0.005, 0.062], [side * 0.097, 0.045, step + 0.12, 0.052], [side * 0.098, 0.035, step + 0.2, 0.034]], '#33291f', 8, 7)
      const shoulder = [side * 0.185, 1.38, -0.01] as const
      const up = reach === 'bark' ? side > 0 : reach === 'left' ? side < 0 : reach === 'right' ? side > 0 : false
      const [elbow, hand]: [readonly [number, number, number], readonly [number, number, number]] = reach === 'bark' && up ? [[0.27, 1.25, 0.24], [0.2, 1.36, 0.5]] : up ? child ? [[side * 0.28, 1.34, 0.02], [side * 0.36, 1.62, 0.02]] : [[side * 0.27, 1.1, 0], [side * 0.34, 0.86, 0.04]] : [[side * 0.25, 1.1, -0.03 - step * 0.3], [side * 0.23, 0.88, 0.07 - step * 0.5]]
      body.tube([[side * 0.13, 1.41, -0.01, 0.07], [...shoulder, 0.072], [...elbow, 0.056], [...hand, 0.045]], coat, 9, 9)
      const beyondHand = new Vector3(...hand).sub(new Vector3(...elbow)).normalize().multiplyScalar(0.075)
      body.tube([[...hand, 0.032], [hand[0] + beyondHand.x, hand[1] + beyondHand.y, hand[2] + beyondHand.z, 0.03], [hand[0] + beyondHand.x * 1.7, hand[1] + beyondHand.y * 1.7, hand[2] + beyondHand.z * 1.7, 0.014]], skin, 7, 4)
    }
    const tip = reach === 'bark' ? 0.22 : 0
    body.within(stand([0, 1.56, 0.01], 0, head, -tip), () => {
      body.tube([[0, -0.1, -0.01, 0.052], [0, 0.02, 0, 0.055]], skin, 8, 1)
      body.ball([0, 0.1, 0.012], [0.082, 0.112, 0.098], skin, 12)
      body.ball([0, 0.128, -0.014], [0.092, 0.11, 0.1], hair, 12)
      if (child) body.ball([0, 0.16, -0.005], [0.097, 0.09, 0.108], coat, 12) // a woollen hat of the jacket's colour
    })
    body.tube([[-0.13, 1.46, 0.02, 0.05], [-0.07, 1.5, -0.1, 0.07], [0.07, 1.5, -0.1, 0.07], [0.13, 1.46, 0.02, 0.05]], mixedCoat(coat), 8, 9)
    if (pack) {
      body.tube([[0, 0.98, -0.2, 0.1], [0, 1.06, -0.235, 0.14], [0, 1.3, -0.24, 0.135], [0, 1.42, -0.2, 0.08]], pack, 10, 8)
      body.tube([[-0.06, 1.04, -0.34, 0.06], [0.06, 1.04, -0.34, 0.06]], mixedCoat(pack), 8, 3)
      for (const side of [-1, 1]) body.tube([[side * 0.1, 1.42, -0.16, 0.022], [side * 0.11, 1.46, 0.01, 0.022], [side * 0.11, 1.3, 0.175, 0.02], [side * 0.14, 1.06, 0.1, 0.018]], '#2c2c2c', 5, 8)
    }
  })
}
const mixedCoat = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('')}`

/** A few of the class that came to walk, and one who has put a hand on the old tree. */
export function people({ floor, share, work: { to } }: Grove, tree: { side: number; out: number }) {
  const body = new Clay(Math.max(0.68, share.solid * 0.86))
  const [u, v] = ARCH.at
  const east = Math.PI / 2
  walker(body, floor, { at: beyond(GIANT.at, tree.out, tree.side), way: -tree.side * Math.PI / 180, size: 0.97, coat: '#a5503c', legs: '#39404a', hair: '#3a2a1e', skin: '#c89472', reach: 'bark', pack: '#4a5a3a' })
  walker(body, floor, { at: [u - 2.6, v + 0.2], way: east + 0.05, size: 1, coat: '#3e5f73', legs: '#4a443a', hair: '#55504a', skin: '#a87450', pack: '#6b5636', stride: 0.16, reach: 'left' })
  walker(body, floor, { at: [u - 2.55, v - 0.34], way: east, size: 0.68, coat: '#b5882e', legs: '#2f3c52', hair: '#20170f', skin: '#8a5a3e', stride: -0.14, reach: 'right' })
  walker(body, floor, { at: [u - 0.8, v + 0.55], way: east - 0.4, size: 0.72, coat: '#7c4a58', legs: '#3b3a42', hair: '#8a6238', skin: '#dcae90', stride: 0.13 })
  body.raise(to, 'people')
}

export function walk(grove: Grove) {
  boardwalk(grove)
  fence(grove)
}
