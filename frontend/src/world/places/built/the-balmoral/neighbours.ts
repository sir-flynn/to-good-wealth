import type { Point, Spot } from '../../kit/building/Faces'
import { column } from '../../kit/building/classical'
import { offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import { LEAD, PALER, POST, REGISTER, SLATE, STATION, STREET, WATERLOO } from './measures'
import { ball, dormer, limb, prism, rounded, SAND, stack } from './parts'
import type { Site } from './rise'

// What stands round the hotel and everybody knows: Register House with its dome, the old post office, and the shops of Princes Street. Their
// windows are painted on, and their ledges, roofs, columns and domes are built.

type Box = readonly [u0: number, v0: number, u1: number, v1: number]
interface Town { site: Site; walls: Mass; roofs: Mass; dormers: Stand[]; lit: Stand[]; stacks: Stand[] }

/** Walls with painted windows, a ledge at some floors, and a cornice. */
function block({ site: { k }, walls }: Town, ring: readonly Spot[], foot: number, storeys: number, storey: number, colour: string, { base = 0, bay = 3.6, ledges = [1] as readonly number[], out = 0.8, near = [] as readonly number[], arched = false, from = 0 } = {}) {
  const top = base + storeys * storey
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (k.fine && near.includes(i)) return front(k, wall(a, b), foot, base, storeys, storey, colour, bay, arched, from)
    walls.wall(a, b, foot, base, top, colour, long < 2 ? undefined : [long / Math.max(1, Math.round(long / bay)), storey, storeys, 7 + i * 3.1 + Math.abs(a[0])])
  })
  for (const n of ledges) k.sweep(SAND, ring, [[0, base + n * storey - 0.3], [out * 0.45, base + n * storey - 0.05], [0, base + n * storey + 0.12]], PALER)
  k.sweep(SAND, ring, [[0, top - 0.7], [out * 0.35, top - 0.5], [out, top - 0.1], [out, top + 0.18], [0, top + 0.25]], PALER)
  return top
}

/** A wall whose windows are built, for the sides that people pass: tall ones on the first floor under hoods, lower ones above, and round heads below if it has them. */
function front(k: Site['k'], W: Wall, foot: number, base: number, storeys: number, storey: number, colour: string, bay: number, arched: boolean, from: number) {
  const n = Math.max(1, Math.round(W.length / bay))
  const openings = Array.from({ length: n * (storeys - from) }, (_, i): Opening => {
    const [f, s] = [Math.floor(i / n) + from, (i % n + 0.5) * W.length / n]
    const [low, high] = f === 0 ? [0.2, 0.84] : f === 1 ? [0.2, 0.82] : [0.24, 0.76]
    return { s, w: Math.min(1.45, bay * 0.36), y0: base + (f + low) * storey, y1: base + (f + high) * storey, floor: f, nx: 2, ny: 1, type: GLAZING.plate, recess: 0.25, sill: f > 0, dark: (i * 7 + n) % 5 < 2 }
  })
  k.front(SAND, W, foot, base + storeys * storey, openings, colour)
  for (const each of openings) {
    if (arched && !each.floor) rounded(k, W, each, 0, colour)
    else k.frame(W, each, each.floor === 1 ? (arched ? 'gable' : 'hood') : 'plain', 0, PALER)
  }
}

/** A long ridge of glass on a flat roof, over the stairs within. */
function skylight(k: Site['k'], [u0, v0, u1, v1]: Box, y: number) {
  const along = v1 - v0 > u1 - u0
  const at = (p: number, q: number, h: number): Point => (along ? [p, y + h, q] : [q, y + h, p])
  const [p0, p1, q0, q1] = along ? [u0, u1, v0, v1] : [v0, v1, u0, u1]
  const m = (p0 + p1) / 2
  const rise = (p1 - p0) * 0.32
  const put = (a: Point, b: Point, c: Point, d: Point) => (along ? k.quad('glow', a, b, c, d, '#7d8f96') : k.quad('glow', b, a, d, c, '#7d8f96'))
  k.box('lead', [u0 - 0.2, y, v0 - 0.2], [u1 + 0.2, y + 0.45, v1 + 0.2], '#7b7f83')
  put(at(p1, q1, 0.45), at(p1, q0, 0.45), at(m, q0, 0.45 + rise), at(m, q1, 0.45 + rise))
  put(at(p0, q0, 0.45), at(p0, q1, 0.45), at(m, q1, 0.45 + rise), at(m, q0, 0.45 + rise))
  for (const [q, way] of [[q1, 1], [q0, -1]] as const) {
    const [a, b] = way > 0 === along ? [p0, p1] : [p1, p0]
    k.tri('glow', at(a, q, 0.45), at(b, q, 0.45), at(m, q, 0.45 + rise), '#7d8f96')
  }
}

/** Slates that slope in on every side, flat within, with dormers towards the side that `seen` names by its number. */
function slates({ site: { k }, roofs, dormers, lit, stacks }: Town, ring: readonly Spot[], top: number, high: number, deep: number, seen: readonly number[] = [], chimneys = true) {
  const inner = offset(ring, -deep)
  ring.forEach(([u, v], i) => {
    const j = (i + 1) % ring.length
    k.quad('slate', [ring[j][0], top, ring[j][1]], [u, top, v], [inner[i][0], top + high, inner[i][1]], [inner[j][0], top + high, inner[j][1]], SLATE)
    if (!seen.includes(i)) return
    const W = wall([u, v], ring[j])
    const n = Math.max(1, Math.round(W.length / 4.4))
    for (let m = 0; m < n; m++) {
      const [x, z] = W.spot((m + 0.5) * W.length / n, -deep * 0.28)
      ;((m * 7 + i + Math.round(Math.abs(u))) % 3 ? dormers : lit).push({ at: [x, top + high * 0.2, z], turn: Math.atan2(W.facing[0], W.facing[1]), size: Math.min(1.2, high / 3) })
    }
  })
  roofs.cap(inner, top + high, '#5d6166')
  const [[a0, b0], , [a1, b1]] = inner
  if (a1 - a0 > 7 && b1 - b0 > 7) skylight(k, [(a0 * 2 + a1) / 3, b0 + 3, (a0 + a1 * 2) / 3, b1 - 3], top + high)
  if (!chimneys) return
  const [[u0, v0], , [u1, v1]] = inner
  for (const u of [u0, u1]) stacks.push({ at: [u, top + high - 2.4, (v0 + v1) / 2], size: [0.8, 0.8, 1.1] })
}

/** The shops opposite, from the west to the corner of Register House: where each begins, how wide, how many floors and how high, and the colour of its stone. */
const SHOPS = [[-190, 21, 5, 3.9, '#9c8d76'], [-169, 17, 4, 4.1, '#b0a288'], [-152, 22, 6, 3.8, '#8f826f'], [-130, 18, 5, 4.2, '#a79a83'], [-95, 24, 6, 3.9, '#a89880'], [-71, 16, 5, 3.8, '#8d8170'], [-55, 17, 5, 4.3, '#b3a68e'], [-38, 15, 4, 4.4, '#9d907b'], [-23, 16, 5, 4, '#a4967e']] as const

function shops(town: Town) {
  const { site: { k, detail } } = town
  const fine = detail.mouldings
  for (const [u, wide, storeys, storey, colour] of SHOPS) {
    const ring = rect(u, STREET.shops - 32, u + wide - 0.05, STREET.shops)
    k.group = 'own shops'
    const top = block(town, ring, -2, storeys, storey, colour, { ledges: fine ? [1, 2, storeys - 1] : [1], bay: wide / Math.round(wide / 3), near: [2], from: 1 })
    slates(town, ring, top + 0.2, storeys > 5 ? 4.6 : 3.4, 3, [2])
    // tall lit panes between posts of dark timber, under a long board
    const W = wall(ring[2], ring[3])
    const n = Math.round(wide / 5)
    k.block('gloss', W, 0.3, W.length - 0.3, storey - 0.85, storey - 0.25, 0, 0.3, ['#1f2a33', '#2b211d', '#22302a'][Math.abs(u) % 3])
    for (let i = 0; i < n; i++) {
      const [a, b] = [0.5 + i * (W.length - 1) / n + 0.25, 0.5 + (i + 1) * (W.length - 1) / n - 0.25]
      k.face('display', W, a, b, 0.75, storey - 0.95, 0.06, ['#f4dcb4', '#ecd2a8', '#dfe0d8'][(i + Math.abs(u)) % 3])
      k.face('gloss', W, a, b, 0.14, 0.75, 0.08, '#24282b')
      if (fine) for (const s of [a, (a + b) / 2, b]) k.block('gloss', W, s - 0.07, s + 0.07, 0.14, storey - 0.85, 0.02, 0.16, '#1e2226')
    }
    // bay windows of stone on the floors above
    if (!fine) continue
    const bays = Math.round(wide) % 2 ? 1 : 2
    for (let i = 0; i < bays; i++) {
      const s = (i + 0.5) * W.length / bays
      const line = [[-1.9, 0], [-1.15, 0.9], [1.15, 0.9], [1.9, 0]].map(([d, out]) => W.spot(s + d, out))
      line.slice(1).forEach((b, j) => {
        const F = wall(line[j], b)
        k.front(SAND, F, storey + 0.15, storey * (storeys - 1), Array.from({ length: storeys - 2 }, (_, f): Opening => ({ s: F.length / 2, w: F.length - 0.36, y0: storey * (f + 1) + 0.95, y1: storey * (f + 2) - 0.6, floor: f, nx: j === 1 ? 2 : 1, ny: 1, type: GLAZING.plate, recess: 0.15, sill: false, dark: (f * 3 + j + i) % 5 < 2 })), colour)
      })
      for (let f = 2; f < storeys; f++) k.sweep(SAND, line, [[0, f * storey - 0.25], [0.16, f * storey - 0.1], [0.16, f * storey + 0.05], [0, f * storey + 0.12]], PALER, false)
      k.cap('lead', line, storey * (storeys - 1) + 0.1, LEAD)
      k.quad(SAND, ...([line[0], line[3], line[2], line[1]].map(([x, z]): Point => [x, storey + 0.15, z]) as [Point, Point, Point, Point]), '#5d5346')
    }
  }
  // a former store at the corner where the trams turn, with a turret over it
  const corner: Spot = [SHOPS[4][0] + 1.4, STREET.shops - 1.4]
  prism(k, SAND, corner, 8, [[1, 4], [2.3, 5.4], [2.3, 27.6], [2.7, 28], [2.7, 28.4]], '#a89880')
  prism(k, 'seamed', corner, 8, [[2.6, 28.4], [2.5, 29.6], [1.9, 31.2], [0.9, 32.4], [0.3, 33], [0.001, 35.4]], LEAD)
}

/** A general in bronze on a rearing horse, high on a plinth, pointing down the bridge. */
function rider({ k }: Site, [u, v]: Spot) {
  const sides = k.fine ? 7 : 5
  k.box(SAND, [u - 1.9, 0, v - 1.3], [u + 1.9, 0.5, v + 1.3], '#8a8073')
  k.box(SAND, [u - 1.5, 0.5, v - 1], [u + 1.5, 3.3, v + 1], '#8a8073')
  k.box(SAND, [u - 1.65, 3.3, v - 1.15], [u + 1.65, 3.55, v + 1.15], '#9a9080', '')
  const part = (a: Point, b: Point, r0: number, r1: number) => limb(k, 'lead', [u + a[0], 3.55 + a[1], v + a[2]], [u + b[0], 3.55 + b[1], v + b[2]], r0, r1, '#3b4038', sides)
  // the horse, which faces west and stands on its hind legs
  part([0.95, 1.35, 0], [-0.55, 2.35, 0], 0.5, 0.46)
  part([-0.5, 2.3, 0], [-1.1, 3.25, 0], 0.4, 0.2)
  part([-1.02, 3.3, 0], [-1.62, 2.95, 0], 0.2, 0.11)
  for (const s of [-0.24, 0.24]) {
    part([0.95, 1.3, s], [1.25, 0.65, s], 0.27, 0.13)
    part([1.25, 0.65, s], [1, 0, s], 0.12, 0.08)
    part([-0.5, 2.05, s], [-1.15, 1.95 + s, s], 0.17, 0.1)
    part([-1.15, 1.95 + s, s], [-1.2, 1.4 + s, s], 0.09, 0.07)
    part([0.1, 2.35, s * 1.3], [-0.15, 1.6, s * 2.1], 0.17, 0.1) // and his legs
  }
  part([1.35, 1.45, 0], [1.75, 0.3, 0], 0.15, 0.1)
  part([0.18, 2.3, 0], [0.1, 3.25, 0], 0.27, 0.3)
  part([0.1, 3.3, 0], [0.08, 3.68, 0], 0.14, 0.15)
  part([0.08, 3.1, 0.25], [-0.75, 3.15, 0.5], 0.11, 0.07)
}

/** Register House: two tall floors of pale stone, a porch of four columns under a gable, a small turret at either end, and a dome behind. */
function register(town: Town) {
  const { site } = town
  const { k, detail } = site
  const fine = detail.mouldings
  const { middle: m, half, front, deep } = REGISTER
  const colour = '#b3a68d'
  const back = front - deep
  k.group = 'own register house'
  const body = rect(m - half + 8, back, m + half - 8, front)
  const top = block(town, body, -1, 2, 6.2, colour, { bay: 4, ledges: [1], out: 0.9, near: [2], arched: true })
  town.roofs.cap(body, top + 0.2, '#6a6c6e')
  k.parapet([[m + half - 8, front], [m + 8, front]], top + 0.2, { style: 'turned', h: 1.1, colour: PALER, finish: SAND })
  k.parapet([[m - 8, front], [m - half + 8, front]], top + 0.2, { style: 'turned', h: 1.1, colour: PALER, finish: SAND })
  for (const way of [-1, 1]) { // the pavilions at its corners
    const u = m + way * (half - 4)
    for (const v of [front - 4 + 0.9, back + 4]) {
      const ring = rect(u - 4, v - 4, u + 4, v + 4)
      const head = block(town, ring, -1, 2, 6.6, colour, { bay: 8, ledges: [1], out: 0.9, near: [1, 2, 3], arched: true })
      k.parapet(ring, head + 0.2, { closed: true, style: null, h: 0.9, colour: PALER, finish: SAND })
      town.roofs.cap(ring, head + 0.3, '#6a6c6e')
      prism(k, SAND, [u, v], 4, [[2.9, head], [2.9, head + 2.9], [3.3, head + 3.1], [3.3, head + 3.4]], colour)
      prism(k, 'lead', [u, v], 8, [[2.1, head + 3.4], [1.9, head + 4.4], [1.1, head + 5.4], [0.2, head + 6], [0.001, head + 8]], LEAD)
    }
    const wing = rect(u - 2.6, back + 8, u + 2.6, front - 7)
    const roof = block(town, wing, -1, 2, 6, colour, { bay: 4, out: 0.6, near: [1, 3] })
    town.roofs.cap(wing, roof + 0.2, '#6a6c6e')
  }
  // the porch: a plain foot with arches, four columns two floors high in all, and a gable
  const [half_, out] = [7.6, 1.5]
  k.box(SAND, [m - half_, 0, front - 0.5], [m + half_, 4.6, front + out], colour)
  k.box(SAND, [m - half_ - 0.15, 4.6, front - 0.5], [m + half_ + 0.15, 4.95, front + out + 0.15], PALER, '')
  const porch = wall([m + half_, front + out], [m - half_, front + out])
  for (const u of [-4.8, 0, 4.8]) {
    const door: Opening = { s: half_ + u, w: 2, y0: 0.9, y1: 3.9, floor: 0, nx: 2, ny: 3, type: GLAZING.plate, dark: u !== 0 }
    k.pane(porch, door.s - 1, door.s + 1, door.y0, door.y1, 0.03, door)
    rounded(k, porch, { ...door, recess: 0 }, 0.05, colour)
  }
  k.quad(SAND, [m - half_, 4.95, front + 0.05], [m + half_, 4.95, front + 0.05], [m + half_, top - 0.9, front + 0.05], [m - half_, top - 0.9, front + 0.05], '#877b68') // shade behind the columns
  for (const u of [-6.9, -2.4, 2.4, 6.9]) column(k, SAND, [m + u, front + out - 0.6], 4.95, top - 1.1, 0.5, PALER, fine ? 12 : 7)
  k.box(SAND, [m - half_, top - 1.1, front - 0.5], [m + half_, top + 0.2, front + out], colour, '')
  const [peak, e] = [top + 3.1, half_ + 0.4]
  const z = front + out + 0.25
  k.tri(SAND, [m - e, top + 0.2, z - 0.2], [m + e, top + 0.2, z - 0.2], [m, peak - 0.2, z - 0.2], '#a29680')
  for (const way of [-1, 1]) {
    const [a, b]: [Point, Point] = [[m + way * (e + 0.2), top + 0.1, z + 0.15], [m, peak, z + 0.15]]
    const deepen = (p: Point, d: number, lift = 0): Point => [p[0], p[1] + lift, p[2] - d]
    const put = (p: Point, q: Point, r: Point, s: Point, finish: string, tone: string) => (way > 0 ? k.quad(finish, p, q, r, s, tone) : k.quad(finish, q, p, s, r, tone))
    put(a, deepen(a, 0, 0.45), deepen(b, 0, 0.45), b, SAND, PALER)
    put(deepen(a, 0, 0.45), deepen(a, 12, 0.45), deepen(b, 12, 0.45), deepen(b, 0, 0.45), 'seamed', '#6f7376')
    put(deepen(a, 0.5), a, b, deepen(b, 0.5), SAND, '#5d5346')
  }
  // the great dome, set back over the rotunda
  const at: Spot = [m, front - deep / 2 - 2]
  const sides = fine ? 28 : 14
  k.lathe(SAND, ...at, [[9.2, top], [9.2, top + 3.8], [9.8, top + 4.1], [9.8, top + 4.5], [8.9, top + 4.7]], colour, sides)
  k.lathe('lead', ...at, [[8.9, top + 4.7], [8.6, top + 6.3], [7.6, top + 8.3], [5.9, top + 10], [3.7, top + 11.2], [1.6, top + 11.8]], '#7f8a8b', sides)
  k.lathe('glow', ...at, [[1.6, top + 11.8], [1.6, top + 12.6], [0, top + 13.2]], '#a9b6b6', 10)
  // steps and a low wall with a balustrade before it
  const [v0, v1] = [front + out, STREET.shops]
  k.box('slabs', [m - half, -0.5, v0 - 1.5], [m + half, 0.9, v1 - 3.6], '#a8a197')
  for (let i = 0; i < 5; i++) for (const way of [-1, 1]) k.box('slabs', [m + way * 9 - 4, 0, v1 - 3.6 + i * 0.4], [m + way * 9 + 4, 0.9 - (i + 1) * 0.15, v1 - 3.2 + i * 0.4], '#a8a197')
  for (const [a, b] of [[half, 13.4], [4.6, -4.6], [-13.4, -half]]) k.parapet([[m + a, v1 - 3.7], [m + b, v1 - 3.7]], 0.9, { style: 'turned', h: 0.95, colour: PALER, finish: SAND })
  rider(site, [m, v1 - 1.9])
}

/** The old post office across the bridge: a palace in the Italian manner, as high as the hotel's eaves, with a deep wall down to the station. */
function office(town: Town) {
  const { site: { k } } = town
  k.group = 'own post office'
  const { rich } = k
  k.rich = false // it is never seen from near
  const [u0, v0, u1, v1] = POST
  const main: Box = [u0 + 0.6, v0 + 0.6, u1 - 0.6, v1 - 0.6]
  const body = rect(...main)
  const top = block(town, body, STATION - 1, 4, 5.1, '#a79a82', { bay: 4.1, ledges: [1, 2], out: 1.1, near: [0, 1, 3], arched: true })
  k.parapet(body, top + 0.2, { closed: true, style: 'turned', h: 1.1, colour: PALER, finish: SAND })
  // slates round two courts, a great light over the hall, and chimneys between
  const courts = [[u0 + 15, v0 + 18, u1 - 15, v0 + 34], [u0 + 15, v1 - 34, u1 - 15, v1 - 18]].map(([a, b, c, d]) => rect(a, b, c, d).reverse())
  const inner = offset(body, -4)
  body.forEach(([u, v], i) => {
    const j = (i + 1) % 4
    k.quad('slate', [body[j][0], top + 0.3, body[j][1]], [u, top + 0.3, v], [inner[i][0], top + 3.4, inner[i][1]], [inner[j][0], top + 3.4, inner[j][1]], SLATE)
  })
  town.roofs.cap(inner, top + 3.4, '#63666a', courts)
  for (const court of courts) court.forEach((a, i) => {
    const b = court[(i + 1) % 4]
    town.walls.wall(a, b, STATION - 1, 0, top + 3.4, '#a79a82', [Math.hypot(b[0] - a[0], b[1] - a[1]) / 4, 5.1, 4, 3 + i])
  })
  skylight(k, [u0 + 17, v0 + 38, u1 - 17, v1 - 38], top + 3.4)
  for (const u of [u0 + 9, u1 - 9]) for (const v of [v0 + 26, v0 + 44, v1 - 26]) town.stacks.push({ at: [u, top + 0.8, v], size: 0.9 })
  const towers: Box[] = [[u0, v0, u0 + 13, v0 + 13], [u1 - 13, v0, u1, v0 + 13], [u0, v1 - 13, u0 + 13, v1], [u1 - 13, v1 - 13, u1, v1]]
  for (const box of towers) {
    const ring = rect(...box)
    const head = block(town, ring, STATION - 1, 5, 5.1, '#ac9f88', { bay: 4.1, ledges: [1, 2, 4], out: 1.1, near: [0, 1, 3], arched: true })
    k.parapet(ring, head + 0.2, { closed: true, style: 'turned', h: 1.1, colour: PALER, finish: SAND })
    const inner = offset(ring, -1.2)
    slates(town, inner, head + 0.3, 3.6, 3, [], false)
    ball(k, [(box[0] + box[2]) / 2, head + 3.9, (box[1] + box[3]) / 2], 0.7, false)
    for (const [u, v] of ring) ball(k, [u, head + 1.4, v], 0.36, false)
  }
  k.rich = rich
}

/**
 * The street beyond the bridge, all of a piece: four floors of pale stone under a balustrade, and at the near end of each row, and half way, a
 * house that stands forward with four columns and a gable.
 */
function waterloo(town: Town) {
  const { site } = town
  const { k, detail } = site
  k.group = 'own waterloo'
  const { rich } = k
  k.rich = false // nobody comes near it
  const [colour, storey, deep] = ['#b5a88f', 4.1, 15]
  for (const [row, way] of [[0, 1], [1, -1]] as const) { // the north side looks south, and the other north
    const front = row ? WATERLOO.south : WATERLOO.north
    const from = WATERLOO.from[row]
    const piece = (WATERLOO.to - from) / 6
    for (let i = 0; i < 6; i++) {
      const proud = i % 3 === 0
      const [u0, u1, line] = [from + i * piece, from + (i + 1) * piece - 0.05, front + (proud ? 0 : -way * 1.2)]
      const ring = way > 0 ? rect(u0, line - deep, u1, line) : rect(u0, line, u1, line + deep)
      const seen = way > 0 ? 2 : 0
      const top = block(town, ring, -3, 4, storey, colour, { bay: piece / Math.round(piece / 3.5), ledges: detail.mouldings ? [1, 3] : [1], out: 0.8, near: proud && !i ? [seen] : [], arched: true })
      slates(town, offset(ring, -0.9), top + 0.25, 3.1, 4.4, i ? [] : [0], false)
      if (!proud) k.parapet([ring[seen], ring[seen + 1]], top + 0.2, { style: 'turned', h: 1, colour: PALER, finish: SAND, piers: false })
      for (const u of [u0 + 1, (u0 + u1) / 2]) town.stacks.push({ at: [u, top - 0.9, line - way * deep * 0.5], size: 0.85 })
      if (!proud) continue
      const m = (u0 + u1) / 2
      const z = (d: number) => line + way * d
      const slab = (y0: number, y1: number, half: number, out: number, tone: string) => k.box(SAND, [m - half, y0, Math.min(z(0), z(out))], [m + half, y1, Math.max(z(0), z(out))], tone, '')
      slab(storey - 0.3, storey + 0.2, 7.4, 1.5, colour)
      slab(top - 1.1, top + 0.3, 7.6, 1.6, PALER)
      if (site.whole || detail.shadows) for (const u of [-6.6, -2.2, 2.2, 6.6]) {
        column(k, SAND, [m + u, z(0.85)], storey + 0.2, top - 1.1, 0.5, PALER, detail.mouldings ? 10 : 6)
        k.box(SAND, [m + u - 0.7, 0, Math.min(z(0), z(1.45))], [m + u + 0.7, storey - 0.3, Math.max(z(0), z(1.45))], colour)
      }
      const [a, b, peak]: Point[] = [[m - way * 8, top + 0.3, z(1.6)], [m + way * 8, top + 0.3, z(1.6)], [m, top + 3.4, z(1.6)]]
      const back = ([u, y]: Point): Point => [u, y, z(-6)]
      k.tri(SAND, a, b, peak, PALER)
      k.quad('seamed', b, back(b), back(peak), peak, '#6f7376')
      k.quad('seamed', back(a), a, peak, back(peak), '#6f7376')
    }
  }
  k.rich = rich
}

export function neighbours(site: Site) {
  const town: Town = { site, walls: new Mass(true), roofs: new Mass(), dormers: [], lit: [], stacks: [] }
  shops(town)
  register(town)
  office(town)
  waterloo(town)
  const { many, mass, whole, detail } = site
  mass('town walls', town.walls, 'fronts', detail.shadows !== false)
  mass('town roofs', town.roofs, 'lead')
  if (!whole) return
  many('dormer', (f) => dormer(f, false), town.dormers, { casts: false })
  many('lit dormer', (f) => dormer(f, true), town.lit, { casts: false })
  many('stack', (f) => stack(f, detail.mouldings), town.stacks, { casts: false })
}
