import type { Spot } from '../../kit/building/Faces'
import { arc } from '../../kit/building/Kit'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Kind } from '../../kit/plants/kinds'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { flat, oval } from '../curves'
import { ARRIVAL, IRON, NORTH_BEDS, NORTH_FOUNTAIN, SOUTH_FENCE, SOUTH_FOUNTAIN } from './measures'

/** The South Lawn's drive, a long loop from the portico down to the fountain and back. */
const DRIVES: { line: Spot[]; wide: number }[] = [
  { wide: 6, line: oval([-1, 85.5], 61, 58, 180, 540, 30) },
  { wide: 6, line: oval([0, -110], 73, 77, 270, 450, 20).map(([u, v]): Spot => [-u, v]) },
  { wide: 5, line: [[-55, 114], [-84, 133], [-122, 135]] }, { wide: 5, line: [[53, 114], [84, 134], [122, 136]] },
]
/** The rose garden beside the west walk, and the garden before the east one. */
const PARTERRES: [number, number, number, number][] = [[-61, 9, -31, 28], [31, 8, 58, 26]]

/** The round pool of a fountain with its stone rim, and the water it throws up. */
function fountain({ k, to, at }: Work, [u, v]: Spot, radius: number, tall: number, name: string) {
  const y = at(u, v)
  k.group = 'own fountains'
  k.lathe('ashlar', u, v, [[radius + 0.5, y - 1], [radius + 0.5, y + 0.42], [radius, y + 0.42], [radius, y - 0.4]], '#d9d3c6', 40)
  const N = 40
  const position: number[] = []
  for (let i = 0; i < N; i++) for (const [r, a] of [[0, 0], [radius + 0.02, i], [radius + 0.02, i + 1]]) position.push(u + Math.sin(a / N * Math.PI * 2) * r, y + 0.24, v + Math.cos(a / N * Math.PI * 2) * r)
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }), { name: `${name} water`, frame: 'building', finish: 'pond', receives: true })
  // veils of water: a tall one in the middle and a ring of low ones, each three sheets that cross, and the white rings where they fall
  const [points, across, flats, over]: number[][] = [[], [], [], []]
  const CORNERS = [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]] as const
  const veil = (cu: number, cv: number, high: number, wide: number) => {
    for (const [s, t] of CORNERS) {
      flats.push(cu + s * wide * 2.6, y + 0.25, cv + t * wide * 2.6)
      over.push(s, t)
    }
    for (const turn of [0.3, 1.35, 2.4]) {
      const [du, dv] = [Math.cos(turn) * wide, Math.sin(turn) * wide]
      const corner = (s: number, t: number) => {
        points.push(cu + du * s * (0.35 + 0.65 * (1 - t)), y + 0.2 + t * high, cv + dv * s * (0.35 + 0.65 * (1 - t)))
        across.push(s, t)
      }
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) corner(s, t)
    }
  }
  veil(u, v, tall, tall * 0.2)
  for (let i = 0; i < 8; i++) veil(u + Math.sin(i * Math.PI / 4) * radius * 0.42, v + Math.cos(i * Math.PI / 4) * radius * 0.42, tall * 0.34, tall * 0.1)
  to.add(shapeOf({ position: values(points, 3), across: values(across, 2) }), { name: `${name} jets`, frame: 'building', finish: 'jet' })
  to.add(shapeOf({ position: values(flats, 3), across: values(over, 2) }), { name: `${name} foam`, frame: 'building', finish: 'foam' })
}

/** Whether a spot of the lawn has to stay open: the drive, the loop within it, and the way the camera looks. */
function open(u: number, v: number) {
  if (v < 27) return true
  const inLoop = ((u + 3) / 66) ** 2 + ((v - 86) / 62) ** 2 < 1
  if (inLoop) return Math.abs(u) < 34 + Math.max(0, 60 - v) * 0.4 || Math.abs(u) > 50
  if (Math.abs(u) < 15 + (v - 130) * 0.09) return true
  return DRIVES.some(({ line, wide }) => line.some(([a, b], i) => i > 0 && near(line[i - 1], [a, b], u, v) < wide / 2 + 3))
}
function near([ax, az]: Spot, [bx, bz]: Spot, u: number, v: number) {
  const [dx, dz] = [bx - ax, bz - az]
  const t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(u - ax - dx * t, v - az - dz * t)
}

/** The old trees: two magnolias by the portico, elms, oaks and cedars in groves on either side of the lawn. */
function trees({ plant, detail }: Work) {
  const random = chance(1792)
  const of = new Map<`${Kind} ${1 | 2 | 3}`, { at: [number, number]; high: number; wide?: number }[]>()
  const put = (kind: Kind, u: number, v: number, high: number, wide?: number, ring: 1 | 2 | 3 = v < 0 && high < 4 ? 1 : 2) => {
    const key = `${kind} ${ring}` as const
    of.set(key, [...(of.get(key) ?? []), { at: [u, v], high, wide }])
  }
  for (const [u, v, high] of [[-19.5, 15.2, 12.6], [20, 15.4, 11.6], [-25, 16.4, 10]] as const) put('magnolia', u, v, high, high * 0.37, detail.shadows || u > 0 ? 3 : 2)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { // a bank of evergreens on both sides of the north steps
    put('laurel', side * (10.1 + i * 2.1), -19.6 - random() * 0.6, 1.9 + random() * 0.5, 1.5)
    put('bush', side * (10.6 + i * 2.1), -21.6 - random() * 0.5, 1.2 + random() * 0.4, 1.3)
  }
  for (const [u, v, high, ring] of [[-29, 131, 7.4, 3], [-35, 119, 6.6, 2], [20, 129, 7, 3], [24, 119, 6.4, 2]] as const) put('maple', u, v, high, undefined, ring)
  put('cedar', -37, 37, 17, undefined, 3)
  for (const [u, v] of [[-13.4, 14.4], [13.4, 14.4], [-16, 12.4], [16, 12.4], [-31, 9], [31, 8]]) put('bush', u, v, 2.3, 2)
  const taken: Spot[] = [[-37, 37], [-33, 43], [-41, 31]]
  const tries = 1500
  const most = detail.garden === 'whole' ? 120 : detail.shadows ? 62 : 34
  const broad: { u: number; v: number; high: number }[] = []
  for (let i = 0; i < tries && taken.length < most; i++) {
    const side = random() < 0.5 ? -1 : 1
    const [u, v] = [side * (30 + random() * 84), 30 + random() * 205]
    if (open(u, v) || Math.hypot(u / 116, Math.max(0, v - 138) / 112) > 0.94 || (v < 40 && u < -58) || taken.some(([a, b]) => Math.hypot(a - u, b - v) < 7.5)) continue
    taken.push([u, v])
    const sort = random()
    if (sort < 0.62) broad.push({ u, v, high: 14 + random() * 9 })
    else if (sort < 0.76) put('magnolia', u, v, 9 + random() * 5)
    else if (sort < 0.92) put('fir', u, v, 13 + random() * 11)
    else put('birch', u, v, 10 + random() * 5)
  }
  // those that look largest to whoever arrives have every leaf, on small screens too, and the outermost, seen only through others, have fewer
  const { from: [eu, , ev] } = ARRIVAL
  const seen = ({ u, v, high }: (typeof broad)[number]) => (v < ev - 20 && Math.abs(u - eu) < (ev - v) * 0.27 ? high / (ev - v) : 0)
  broad.sort((a, b) => seen(b) - seen(a)).forEach(({ u, v, high }, i) => put('broad', u, v, high, undefined, i < (detail.shadows ? 5 : 3) ? 3 : Math.abs(u) > 70 ? 1 : 2))
  for (const u of [-86, -62, 62, 86]) for (const v of [-88, -66]) put('broad', u + random() * 8 - 4, v + random() * 10 - 5, 15 + random() * 6)
  for (const [u, v] of [[-44, -70], [36, -62], [-28, -92], [30, -94], [-46, -52], [47, -50]]) put('broad', u, v, 13 + random() * 6)
  for (const [key, list] of of) {
    const [kind, ring] = key.split(' ') as [Kind, string]
    plant(kind, list.map((tree) => ({ ...tree, wide: tree.wide ?? tree.high * NATURE[kind].wide * (0.95 + random() * 0.2) })), Number(ring) as 1 | 2 | 3)
  }
}

const [RED, PALE, ROSE, BOX] = [['#d8262c', '#c81f2a', '#e2443a'], ['#ffffff', '#f7f5ec'], ['#f0c9cf', '#fbf7ec', '#d9566b', '#f3e6a8'], ['#234c28', '#1f4424', '#2b5429']]
const HEDGE = '#26522c'

function hedges({ k, at, flowers, whole, detail }: Work) {
  /** How many of the flowers there is room for, and how much larger each is then. */
  const [share, size] = whole ? [1, 1] : detail.shadows ? [0.6, 1.2] : [0.38, 1.46]
  k.group = 'own hedges'
  const row = (line: readonly Spot[], high: number, thick: number) => alongLine(k, 'hedge', line.flat(), at, { high, thick, colour: HEDGE, step: 3 })
  const random = chance(5)
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  // a clipped ring round the south fountain, roughened along its edges, with red and white flowers outside it
  const [fu, fv] = SOUTH_FOUNTAIN
  const [RING, HIGH, THICK] = [14.6, 1.1, 1.3]
  row(arc(SOUTH_FOUNTAIN, RING, 0, Math.PI * 2, 72), HIGH, THICK)
  flowers(Array.from({ length: 1500 }, (_, i) => {
    const a = random() * Math.PI * 2
    const edge = (i % 3 ? 0.48 : 0.5 - random() * 0.9) * THICK * (i % 4 ? 1 : -1) // most of them along its rims
    const [u, v] = [fu + Math.sin(a) * (RING + edge), fv + Math.cos(a) * (RING + edge)]
    return { at: [u, v] as const, y: at(u, v) + HIGH - 0.05 - (i % 3 ? random() * 0.12 : 0), size: 0.17 + random() * 0.15, colour: pick(BOX) }
  }), 'hedge')
  const beds: Parameters<Work['flowers']>[0][number][] = []
  /** Flowers between two rings round a middle. */
  const ring = ([u, v]: Spot, inner: number, outer: number, n: number, colours: readonly string[], [a0, a1] = [0, Math.PI * 2]) => {
    for (let i = 0; i < n * share; i++) {
      // set evenly, each a little out of its place, so that a bed has no holes
      const [a, r] = [a0 + (a1 - a0) * (i + 0.5 + (random() - 0.5) * 0.9) / (n * share), inner + (i * 0.618 % 1 * 0.8 + random() * 0.2) * (outer - inner)]
      beds.push({ at: [u + Math.sin(a) * r, v + Math.cos(a) * r], size: (0.42 + random() * 0.25) * size, colour: pick(colours) })
    }
  }
  ring(SOUTH_FOUNTAIN, 15.7, 16.8, 800, RED)
  ring(SOUTH_FOUNTAIN, 16.9, 17.5, 520, PALE)
  ring(NORTH_FOUNTAIN, 6.9, 8.3, 420, RED)
  for (const [a0, a1] of NORTH_BEDS.turns) { // two crescents of low box with flowers, on either side of the north fountain
    const { inner, outer } = NORTH_BEDS
    for (const r of [inner, outer]) row(arc(NORTH_FOUNTAIN, r, a0, a1, 14), 0.42, 0.45)
    ring(NORTH_FOUNTAIN, inner + 0.5, outer - 0.5, 150, [...PALE, ...RED, '#e9a7b4'], [a0, a1])
  }
  for (const [u0, v0, u1, v1] of PARTERRES) {
    for (const v of [v0, v1]) row([[u0, v], [u1, v]], 0.55, 0.6)
    for (const u of [u0, u1]) row([[u, v0], [u, v1]], 0.55, 0.6)
    for (let i = 0; i < 260 * share; i++) {
      const [low, u] = [i % 2 > 0, u0 + 1 + (i + random()) / (260 * share) * (u1 - u0 - 2)]
      beds.push({ at: [u, low ? v0 + 0.8 + random() * 2 : v1 - 0.8 - random() * 2], size: (0.4 + random() * 0.3) * size, colour: pick(ROSE) })
    }
  }
  row([[-26, 12], [-14.4, 12]], 0.9, 1)
  row([[14.4, 12], [26, 12]], 0.9, 1)
  flowers(beds, 'flower', true)
}

/** Lamps along the drive, the fence round the grounds, and those who are there this evening. */
function drives(work: Work) {
  const { k, at, lamps, cars, people, whole } = work
  k.group = 'own lamp posts'
  const [loop] = DRIVES
  let left = 8
  loop.line.slice(1).forEach((b, i) => {
    const a = loop.line[i]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (; left < long; left += 24) {
      const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const [u, v] = [a[0] + p * left + q * 4, a[1] + q * left - p * 4]
      if (Math.abs(u) < 8 && v < 40) continue // none before the door
      const y = at(u, v)
      k.lathe('iron', u, v, [[0.2, y - 0.1], [0.18, y + 0.3], [0.07, y + 0.5], [0.05, y + 2.9], [0.13, y + 3.05]], IRON, whole ? 7 : 5)
      lamps.push({ u, v, y: y + 3.25, round: true })
    }
    left -= long
  })
  k.group = 'own fence'
  alongLine(k, 'railing', flat(SOUTH_FENCE), at, { high: 2, thick: 0.06, colour: IRON, foot: 0, step: 8 })
  cars([{ at: [-33.5, 36.6], turn: -Math.PI / 2 + 0.62 }, { at: [31.5, 36.4], turn: -Math.PI / 2 - 0.62, colour: '#12161f' }, { at: [-14, -35], turn: 1.32 }])
  people([
    { u: 1.5, v: 18, n: 2 }, { u: -2.2, v: 18.8, n: 1, turn: 0.2 }, { u: -7.4, v: 21.4, n: 2, pose: 'walk', turn: 2.8 }, { u: -10.6, v: 22.4, n: 3 },
    { u: -44, v: 20, n: 4, pose: 'glass' }, { u: -38, v: 16, n: 3, pose: 'glass' }, { u: -52, v: 15, n: 2 }, { u: 1, v: -36, n: 2 }, { u: -3.4, v: -37.6, n: 2, pose: 'walk', turn: 1.9 }, { u: -11, v: -38.5, n: 3 },
  ])
}

export function garden(work: Work) {
  trees(work)
  fountain(work, SOUTH_FOUNTAIN, 11.6, 6.4, 'south fountain')
  fountain(work, NORTH_FOUNTAIN, 5.6, 4.2, 'north fountain')
  hedges(work)
  drives(work)
}

const [LAWN, SOIL] = ['#5f7f35', '#43372a']
/** The lawns, mown in long stripes towards the house, the drives, and the beds. */
export function paintGarden(pen: Pen) {
  const trace = (line: readonly Spot[], close = false) => {
    pen.beginPath()
    if (close) line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    else {
      pen.moveTo(...line[0])
      for (let i = 1; i < line.length - 1; i++) pen.quadraticCurveTo(...line[i], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2)
      pen.lineTo(...line[line.length - 1])
    }
    if (close) pen.closePath()
  }
  const grounds: Spot[] = [[-116, -96], [116, -96], ...SOUTH_FENCE.toReversed()]
  trace(grounds, true)
  pen.save()
  pen.clip()
  pen.fillStyle = LAWN
  pen.fillRect(-130, -100, 260, 360)
  for (let u = -116, i = 0; u < 116; u += 3.4, i++) {
    pen.fillStyle = i % 2 ? 'rgba(170,190,92,.07)' : 'rgba(24,52,14,.07)'
    pen.fillRect(u, 24, 3.4, 240)
  }
  pen.save() // the north lawn is mown from corner to corner
  pen.beginPath()
  pen.rect(-116, -96, 232, 76)
  pen.clip()
  pen.translate(0, -58)
  pen.rotate(0.62)
  for (let u = -130, i = 0; u < 130; u += 2.6, i++) {
    pen.fillStyle = i % 2 ? 'rgba(176,196,96,.12)' : 'rgba(20,48,12,.12)'
    pen.fillRect(u, -120, 2.6, 240)
  }
  pen.restore()
  const random = chance(12)
  for (let i = 0; i < 2600; i++) {
    const [u, v, r] = [(random() - 0.5) * 230, -95 + random() * 345, 0.6 + random() * 3]
    pen.fillStyle = random() < 0.5 ? 'rgba(150,160,80,.07)' : 'rgba(30,50,16,.08)'
    pen.beginPath()
    pen.ellipse(u, v, r, r * 0.7, random() * 3, 0, 7)
    pen.fill()
  }
  pen.restore()
  pen.lineCap = pen.lineJoin = 'round'
  for (const [extra, colour] of [[0.9, '#cfc8ba'], [0.1, '#565a52']] as const) for (const { line, wide } of DRIVES) {
    trace(line)
    pen.strokeStyle = colour
    pen.lineWidth = wide + extra
    pen.stroke()
  }
  // before the south door the drive opens into a small court
  trace([[-13, 21], [13, 21], [19, 30], [-19, 30]], true)
  pen.fillStyle = '#565a52'
  pen.fill()
  pen.fillStyle = '#c4baa8'
  for (const [u0, v0, u1, v1] of PARTERRES) {
    pen.fillRect(u0 - 1.6, v0 - 1.6, u1 - u0 + 3.2, v1 - v0 + 3.2)
    pen.fillStyle = SOIL
    pen.fillRect(u0, v0, u1 - u0, v1 - v0)
    pen.fillStyle = '#668a3a'
    pen.fillRect(u0 + 3.6, v0 + 3.6, u1 - u0 - 7.2, v1 - v0 - 7.2)
    pen.fillStyle = '#c4baa8'
  }
  for (const [[u, v], r] of [[SOUTH_FOUNTAIN, 17.8], [NORTH_FOUNTAIN, 8.6]] as const) {
    pen.beginPath()
    pen.arc(u, v, r, 0, 7)
    pen.fillStyle = SOIL
    pen.fill()
    pen.beginPath()
    pen.arc(u, v, r - (r > 10 ? 4.6 : 1.8), 0, 7)
    pen.fillStyle = '#b9b0a0'
    pen.fill()
  }
  for (const [a0, a1] of NORTH_BEDS.turns) {
    const { inner, outer } = NORTH_BEDS
    pen.beginPath()
    arc(NORTH_FOUNTAIN, outer + 0.3, a0, a1, 20).concat(arc(NORTH_FOUNTAIN, inner - 0.3, a1, a0, 20)).forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    pen.closePath()
    pen.fillStyle = SOIL
    pen.fill()
  }
  // where the house meets the grass the sky does not reach
  for (let u = -108; u <= 84; u += 4) shade(pen, u, u < -64 ? 34 : u > 60 ? 16.5 : Math.abs(u) < 11 ? 18 : 9.6, 4.5, 0.3)
}
