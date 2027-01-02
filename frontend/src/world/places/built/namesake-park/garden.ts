import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import { leaves, type Lobe } from '../../kit/plants/crowns'
import { type Kind, NATURE } from '../../kit/plants/kinds'
import { BARK, LOOSE, MANY, SPRAY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import { flat, oval } from '../curves'
import type { Work } from '../kind'
import { apart, BAND, BEDS, EAST, INK, NORTH, PATHS, SOUTH, SWING, tint, trodden, WALL, WEST } from './measures'
import { many } from './parts'

const SPRING = tint(1.28, 1.22, 0.72)
/** A copper beech has leaves of its own, and not those of a lime. */
const COPPER = tint(1.02, 1, 1)
const SILVER = tint(1.5, 1.5, 2.6)
type Stood = readonly [u: number, v: number, high: number, ring?: 3 | 2 | 1, wide?: number]

/** Limes along the edges, not yet twenty years old, with their new leaves. Nothing tall stands where the hill of tombs is seen from the gate. */
const LIMES: readonly Stood[] = [
  [-43.4, 52, 12.5], [-43.2, 37.5, 13.2], [-43, 23, 12.2], [-42.4, 6, 13.6], [-43, -11, 12], [-42.4, -27, 13], [-42.6, -43, 11.6], [-36, -57, 12.6],
  [42.8, 53, 12.4], [43, 37, 13], [42.6, 21.5, 11.8], [33, -52, 12.4], [43, -58, 11.4], [-25, 55, 11.6], [27, 55.5, 11.2],
]
const OTHERS: readonly [Kind, Stood, Color?][] = [
  ['broad', [32, -10, 13, 3, 4.6], COPPER], ['broad', [-32.5, 15, 14.2, 3, 5.2], tint(0.95, 1.06, 0.66)],
  ['birch', [-25.4, -52, 10.4]], ['birch', [-27.8, -49.4, 8.8]], ['birch', [25.6, -56.2, 9.6]], ['birch', [-35, -22, 9.8]],
  ['broad', [-26, -19, 8.4, 2, 2.8], tint(1.6, 1.5, 1.3)], ['broad', [38.5, -44, 7.2, 2, 2.4], tint(1.5, 1.35, 1.1)], ['broad', [-36.4, 30, 7.6, 2, 2.6], tint(1.5, 1.4, 1.1)],
]
const [CHERRY, THORN] = ['cherry', 'thorn'] as const
const BLOSSOM: readonly [typeof CHERRY | typeof THORN, Stood][] = [
  [CHERRY, [-20.5, 11, 6, 3]], [CHERRY, [-27, 43.6, 6.2, 3]], [CHERRY, [32.5, 30.5, 6, 3]], [CHERRY, [22.6, 39, 5.6, 3]],
  [THORN, [43.5, 2, 4.8]], [THORN, [44, -24, 4.4]], [THORN, [-31, -40, 5]], [THORN, [33, -17, 4.2]],
]

/** A young lime, or another round tree of a park: seven clouds of small leaves on forked boughs, with no bare ball between them. */
function lime(finesse: 1 | 2, [dark, light] = ['#33461a', '#86994a']) {
  const plant = new Plant()
  const fine = finesse === 2
  const lobes: Lobe[] = [[0, 1.92, 0, 0.62, 0.62], [0.42, 1.36, 0.22, 0.54, 0.5], [-0.42, 1.42, -0.2, 0.54, 0.52], [0.06, 1.24, -0.5, 0.5, 0.44], [-0.14, 1.2, 0.5, 0.52, 0.44], [0.2, 0.98, 0.1, 0.62, 0.36], [0.16, 2.1, -0.16, 0.48, 0.42], [-0.2, 2.06, 0.2, 0.46, 0.42]]
  leaves(plant, chance(41 + finesse), lobes, fine ? 800 : 120, fine ? 0.27 : 0.5, fine ? [LOOSE, LOOSE, SPRAY] : [MANY], dark, light, 2.5, { inner: fine ? 0.7 : 0.82, core: fine ? 1 : 0, few: !fine, rough: fine ? 0.42 : 0, loose: fine ? 1 : 0.6 })
  forked(plant, 0.07, 0.95, 1.5, 0.5, fine)
  return plant.build(2.5)
}
const [UP, TURN] = [new Vector3(0, 1, 0), new Quaternion()]
const WOOD = new Color('#64574a')
function forked(plant: Plant, foot: number, fork: number, top: number, reach: number, fine: boolean, bark = WOOD) {
  plant.trunk(foot, foot * 0.66, fork + 0.2, bark, BARK, fine ? 8 : 5)
  if (fine) for (let i = 0; i < 5; i++) { // boughs, so that it does not stand on a stick
    const a = i * 1.2566 + 0.3
    const [from, tip] = [new Vector3(0, fork * 0.8, 0), new Vector3(Math.sin(a) * reach, top, Math.cos(a) * reach)]
    const way = tip.clone().sub(from)
    const bough = new CylinderGeometry(foot * 0.24, foot * 0.5, way.length(), 5, 1, true).translate(0, way.length() / 2, 0)
    bough.applyQuaternion(TURN.setFromUnitVectors(UP, way.normalize())).translate(from.x, from.y, from.z)
    plant.solid(bough, BARK, () => bark, undefined, 0.5)
  }
}

/** A small tree covered with blossom, a unit high and a unit in reach. */
function blossom(kind: typeof CHERRY | typeof THORN, finesse: 0 | 1 | 2) {
  const plant = new Plant()
  const lobes: Lobe[] = [[0, 1.5, 0, 0.66, 0.5], [0.48, 1.2, 0.2, 0.5, 0.4], [-0.46, 1.26, -0.2, 0.52, 0.42], [0.08, 1.16, -0.52, 0.48, 0.38], [-0.14, 1.14, 0.52, 0.5, 0.38]]
  const [dark, light] = kind === CHERRY ? ['#a5657a', '#fbd9e2'] : ['#68784a', '#f3efdc']
  const tall = 2
  leaves(plant, chance(kind.length * 7 + finesse), finesse ? lobes : [[0, 1.35, 0, 0.92, 0.66]], [16, 100, 420][finesse], [0.9, 0.5, 0.27][finesse], finesse === 2 ? [LOOSE] : [MANY], dark, light, tall, { inner: finesse === 2 ? 0.72 : 0.82, core: finesse === 2 ? 1 : 0, few: finesse < 2, rough: finesse === 2 ? 0.3 : 0, loose: 0.9 })
  forked(plant, 0.07, 0.9, 1.28, 0.44, finesse === 2, new Color('#5b443c'))
  return plant.build(tall)
}

function trees({ plant, to, at, whole, detail, random }: Work) {
  const of = new Map<string, Parameters<Work['plant']>[1][number][]>()
  const put = (kind: Kind, [u, v, high, ring = 2, wide = high * NATURE[kind].wide]: Stood, colour?: Color) => {
    const key = `${kind} ${ring}`
    of.set(key, [...(of.get(key) ?? []), { at: [u, v], high, wide, ...(colour && { tint: colour }) }])
  }
  for (const each of LIMES) put('broad', [each[0], each[1], each[2], each[3], each[2] * 0.3], SPRING.clone().multiplyScalar(0.9 + random() * 0.2))
  for (const [kind, each, colour] of OTHERS) put(kind, each, colour)
  for (const [key, list] of of) {
    const [kind, ring] = key.split(' ')
    if (kind === 'broad') { // the kit's own shows its dark core where it is looked at from below
      const finesse = whole || detail.shadows || ring === '3' ? 2 : 1
      const sorts = [[list.filter((each) => each.tint !== COPPER), 'lime', undefined], [list.filter((each) => each.tint === COPPER), 'beech', ['#3d1b20', '#8f4d48']]] as const
      for (const [some, name, tones] of sorts) to.crowd(to.shape(`${name} ${finesse}`, () => lime(finesse, tones && [...tones])), some.map(({ at: [u, v], high, wide = high * 0.3, tint: colour = SPRING }) => ({ at: [u, at(u, v) - 0.1, v], turn: random() * 6.3, size: [wide, high, wide], colour })), { name: `own trees ${name}${ring}`, frame: 'building', finish: 'leaves', casts: true, receives: true })
      continue
    }
    plant(kind as Kind, list, Number(ring) as 3 | 2 | 1)
  }
  for (const kind of [CHERRY, THORN]) {
    const finesse = whole ? 2 : 1
    to.crowd(to.shape(`${kind} ${finesse}`, () => blossom(kind, finesse)), BLOSSOM.filter(([each]) => each === kind).map(([, [u, v, high]]) => {
      const light = 0.94 + random() * 0.1
      return { at: [u, at(u, v) - 0.05, v], turn: random() * 6.3, size: [high * 0.47, high, high * 0.47], colour: new Color(light, light, light) }
    }), { name: `own trees ${kind}`, frame: 'building', finish: 'leaves', casts: true, receives: true })
  }
  // candles on the horse chestnut
  if (!whole) return
  const [[, [cu, cv, high, , wide = 5]]] = OTHERS.slice(1)
  many({ to }, 'horse chestnut candles', (k) => k.lathe('skin', 0, 0, [[0.05, 0], [0.065, 0.06], [0.04, 0.18], [0, 0.28]], '#efe6d2', 5), Array.from({ length: 230 }, () => {
    const [a, up] = [random() * 6.3, random() ** 1.3 * 0.94]
    const r = Math.sqrt(1 - up * up) * wide * 0.74
    return { at: [cu + Math.sin(a) * r, at(cu, cv) + high * (0.55 + up * 0.4), cv + Math.cos(a) * r] as const }
  }), { casts: false, spare: 'detail' })
}

/** What is clipped or sown: a hedge of hornbeam within the fences, the two round beds, and box at the feet of the bandstand. */
function planting(work: Work) {
  const { k, at, plant, flowers, whole, detail } = work
  const random = chance(1)
  k.group = 'own hedges'
  const row = (line: readonly Spot[], high: number, thick: number, colour: string, step = 5) => alongLine(k, 'hedge', flat(line), at, { high, thick, colour, step })
  const HORNBEAM = '#54762f'
  row([[WEST + 1.5, SOUTH - 1.5], [WEST + 1.5, NORTH + 1.4], [WALL.west - 2.4, NORTH + 1.4]], 1.4, 0.9, HORNBEAM)
  row([[22.6, NORTH + 1.4], [EAST - 0.8, NORTH + 1.4], [EAST - 0.8, SOUTH - 1.6], [10.5, SOUTH - 1.6]], 1.4, 0.9, HORNBEAM)
  row([[-10.5, SOUTH - 1.6], [WEST + 1.5, SOUTH - 1.6]], 1.4, 0.9, HORNBEAM)
  if (whole) { // a clipped hedge is never quite smooth
    const tufts: Parameters<typeof flowers>[0][number][] = []
    for (const [[u0, v0], [u1, v1]] of [[[10.5, SOUTH - 1.6], [EAST - 1, SOUTH - 1.6]], [[-10.5, SOUTH - 1.6], [WEST + 1.5, SOUTH - 1.6]], [[EAST - 0.8, SOUTH - 2], [EAST - 0.8, NORTH + 2]]] as [Spot, Spot][]) {
      const long = Math.hypot(u1 - u0, v1 - v0)
      for (let i = 0; i < long * 7; i++) {
        const [t, out] = [random(), (random() - 0.5) * 0.9]
        const [u, v] = [u0 + (u1 - u0) * t + (u0 === u1 ? out : 0), v0 + (v1 - v0) * t + (u0 === u1 ? 0 : out)]
        tufts.push({ at: [u, v], y: at(u, v) + 1.36, size: 0.2 + random() * 0.16, colour: ['#6f9140', '#587a32', '#7f9f4a'][i % 3] })
      }
    }
    flowers(tufts, 'hedge')
  }
  // pink tulips and forget-me-nots among leaves of silver green
  const [share, size] = whole ? [1, 1] : detail.shadows ? [0.5, 1.35] : [0.34, 1.6]
  const beds: Parameters<typeof flowers>[0][number][] = []
  const silver: Parameters<typeof plant>[1][number][] = []
  for (const bed of BEDS) {
    row(oval(bed, 2, 2, 0, 360, 36), 0.24, 0.26, '#3d6230', 2)
    for (let i = 0; i < 250 * share; i++) {
      const [a, r] = [i * 2.39996, Math.sqrt((i + 0.5) / (250 * share)) * 1.72]
      beds.push({ at: [bed[0] + Math.sin(a) * r, bed[1] + Math.cos(a) * r], y: at(...bed) + 0.04 + (1 - r / 2) * 0.16, size: (0.27 + random() * 0.14) * size, colour: r < 0.55 ? '#f4ecdf' : r < 1.25 ? ['#df7f9d', '#cf5f86', '#eba7b9'][i % 3] : ['#c9d6d8', '#a9bccb', '#e9b9c6'][i % 3] })
    }
    for (let i = 0; i < 9; i++) silver.push({ at: [bed[0] + Math.sin(i * 0.698) * 1.3, bed[1] + Math.cos(i * 0.698) * 1.3], high: 0.42, wide: 0.3, tint: SILVER })
  }
  flowers(beds, 'flower', true)
  plant('bush', silver, 1)
  // shrubs at the ends of the wall and by the gate
  const shrubs: readonly [Kind, number, number, number, Color?][] = [
    ['laurel', -23.4, -57.6, 2.4], ['bush', -25, -59.4, 1.8], ['bush', 22.9, -58.2, 1.7, tint(1.2, 1.2, 0.8)], ['laurel', 25, -60.8, 2.2], ['bush', 20.2, -62.4, 1.9],
    ['laurel', -12, 60.3, 1.9], ['laurel', 12.2, 60.4, 1.8], ['bush', -14, 59.6, 1.3, tint(1.3, 1.25, 0.9)], ['bush', 14.3, 59.7, 1.3, tint(1.3, 1.25, 0.9)],
  ]
  for (const [kind, u, v, high, colour] of shrubs) plant(kind, [{ at: [u, v], high, ...(colour && { tint: colour }) }], 2)
}

/** Old bricks set on end along both sides of the paths, and round the gravel of the bandstand. */
function edging({ k, at, whole }: Work) {
  k.group = 'own path edges'
  const put = (line: readonly Spot[]) => line.length > 1 && alongLine(k, 'oldbrick', flat(line), at, { high: 0.055, thick: 0.13, foot: 0.1, colour: '#9a5a48', step: 9 })
  /** Only what does not cross another path. */
  const pieces = (line: readonly Spot[], own: number) => {
    let now: Spot[] = []
    for (const spot of line) {
      const crossed = PATHS.some(({ line: other, wide }, i) => i !== own && other.some((_, n) => n > 0 && closer(other[n - 1], other[n], spot, wide / 2 - 0.05))) || (own >= 0 && Math.hypot(spot[0] - BAND.at[0], spot[1] - BAND.at[1]) < BAND.round - 0.05) || Math.hypot(spot[0] - SWING.at[0], spot[1] - SWING.at[1]) < SWING.sand + 0.1
      if (crossed) {
        put(now)
        now = []
      } else now.push(spot)
    }
    put(now)
  }
  PATHS.forEach(({ line, wide }, own) => {
    for (const side of [-1, 1]) pieces(closely(line, whole ? 0.6 : 3).map(([u, v, p, q]): Spot => [u - q * side * (wide / 2 + 0.06), v + p * side * (wide / 2 + 0.06)]).filter(([, v]) => v < SOUTH - 0.6), own)
  })
  pieces(oval(BAND.at, BAND.round, BAND.round, 0, 360, whole ? 80 : 40), -1)
}
const closer = (a: Spot, b: Spot, [u, v]: Spot, by: number) => apart(a, b, u, v) < by
/** The same line in short steps, with the way it runs at each. */
function closely(line: readonly Spot[], step: number): [number, number, number, number][] {
  const all = line.slice(1).flatMap((b, i) => {
    const a = line[i]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(long / step))
    return Array.from({ length: n }, (_, m): [number, number, number, number] => [a[0] + (b[0] - a[0]) * m / n, a[1] + (b[1] - a[1]) * m / n, (b[0] - a[0]) / long, (b[1] - a[1]) / long])
  })
  const [, , p, q] = all[all.length - 1]
  return [...all, [...line[line.length - 1], p, q]]
}

/** Blades of grass where the mower does not reach: along the edges of paths, about the trees, at the foot of the wall. */
function grass({ to, at, detail }: Work) {
  const random = chance(5)
  const spots: Spot[] = []
  const free = (u: number, v: number) => !trodden(u, v, 0.1) && BEDS.every(([a, b]) => Math.hypot(u - a, v - b) > 2.2)
  const some = (u: number, v: number, by: number, n: number) => {
    for (let i = 0; i < n * (detail.corners ? 3 : 1); i++) {
      const spot: Spot = [u + (random() - 0.5) * by, v + (random() - 0.5) * by]
      if (free(...spot)) spots.push(spot)
    }
  }
  for (const { line, wide } of PATHS) for (const [u, v, p, q] of closely(line, 0.5)) for (const side of [-1, 1]) if (v > -12) some(u - q * side * (wide / 2 + 0.3), v + p * side * (wide / 2 + 0.3), 0.42, 4)
  for (const [u, v] of [...LIMES, ...OTHERS.map(([, each]) => each), ...BLOSSOM.map(([, each]) => each)]) some(u, v, 1.3, 26)
  for (let u = WALL.west - 1; u < 22; u += 0.25) some(u, WALL.line + 0.5, 0.6, 3)
  many({ to }, 'garden things grass', (k) => {
    for (const [x, z, lean, turn] of [[0, 0, 0.05, 0.2], [0.05, 0.03, -0.04, 1.9], [-0.05, 0.02, 0.03, 3.4], [0.01, -0.05, -0.06, 4.9]]) {
      const [c, s] = [Math.cos(turn) * 0.011, Math.sin(turn) * 0.011]
      const tip: Point = [x + lean, 0.115, z + lean * 0.6]
      k.tri('blade', [x - c, 0, z - s], [x + c, 0, z + s], tip, '#ffffff')
    }
  }, spots.map(([u, v]) => ({ at: [u, at(u, v) - 0.005, v] as const, turn: random() * 6.3, size: 0.5 + random() * 0.55, colour: new Color(['#5f8038', '#6f8f42', '#547333', '#86a050'][Math.floor(random() * 4)]) })), { casts: false, spare: 'detail' })
}

export function garden(work: Work) {
  trees(work)
  planting(work)
  edging(work)
  if (work.whole) grass(work)
}

/** The lawn in soft stripes, paths of fine pinkish gravel, sand, soil, and what lies under the trees in blossom. */
export function paintGarden(pen: Pen) {
  const random = chance(12)
  const disc = ([u, v]: Spot, r: number, colour: string, tall = r) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, r, tall, 0, 0, 7)
    pen.fill()
  }
  const trace = (line: readonly Spot[]) => {
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
  }
  // rough grass outside the fences, up to the railway's bank
  pen.fillStyle = '#6a7546'
  pen.fillRect(WEST - 13, NORTH - 22, EAST - WEST + 30, SOUTH - NORTH + 20)
  for (let i = 0; i < 900; i++) {
    const [u, v] = [WEST - 13 + random() * 125, NORTH - 22 + random() * 146]
    if (u < WEST || u > EAST || v < NORTH) disc([u, v], 0.5 + random() * 2, random() < 0.5 ? 'rgba(150,140,84,.14)' : 'rgba(50,64,26,.14)')
  }
  pen.save()
  pen.beginPath()
  pen.rect(WEST, NORTH, EAST - WEST, SOUTH - NORTH)
  pen.clip()
  pen.fillStyle = INK.lawn
  pen.fillRect(WEST, NORTH, EAST - WEST, SOUTH - NORTH)
  pen.save()
  pen.rotate(-0.3)
  for (let u = -110, i = 0; u < 110; u += 2.2, i++) {
    pen.fillStyle = i % 2 ? 'rgba(176,200,104,.1)' : 'rgba(24,52,14,.08)'
    pen.fillRect(u, -110, 2.2, 220)
  }
  pen.restore()
  for (let i = 0; i < 1900; i++) disc([WEST + random() * 95, NORTH + random() * 129], 0.4 + random() * 2.2, random() < 0.5 ? 'rgba(160,172,84,.07)' : 'rgba(30,52,16,.08)', 0.3 + random() * 1.6)
  // worn earth where children cut the corner, and bare ground under the old wall
  for (let i = 0; i < 300; i++) {
    const t = random()
    disc([-12 + t * 9 + (random() - 0.5) * 1.4, 36 - t * 20 + (random() - 0.5) * 1.4], 0.5 + random() * 0.8, 'rgba(128,116,82,.025)')
  }
  for (let i = 0; i < 1500; i++) disc([-22 + random() * 44, WALL.line + random() ** 1.7 * 3.4], 0.12 + random() * 0.45, random() < 0.5 ? 'rgba(122,96,74,.16)' : 'rgba(104,112,58,.16)')
  for (const [u, v, high] of [...LIMES, ...OTHERS.map(([, each]) => each)]) {
    shade(pen, u, v, high * 0.26, 0.22)
    for (let i = 0; i < 60; i++) {
      const [a, r] = [random() * 6.3, random() ** 1.6 * 1.1]
      disc([u + Math.sin(a) * r, v + Math.cos(a) * r], 0.1 + random() * 0.2, 'rgba(92,72,50,.28)')
    }
  }
  const petals = () => {
    for (const [kind, [u, v, high]] of BLOSSOM) for (let i = 0; i < (kind === CHERRY ? 1500 : 300); i++) {
      const [a, r] = [random() * 6.3, random() ** 0.8 * (0.4 + random() * 0.6) * high * 0.72]
      disc([u + Math.sin(a) * r, v + Math.cos(a) * r * 0.9], 0.035 + random() * 0.035, kind === CHERRY ? 'rgba(240,200,208,.5)' : 'rgba(240,236,222,.35)')
    }
  }
  petals()
  pen.lineCap = pen.lineJoin = 'round'
  for (const [more, colour] of [[0.5, 'rgba(70,74,44,.5)'], [0, INK.gravel]] as const) {
    for (const { line, wide } of PATHS) {
      trace(line)
      pen.strokeStyle = colour
      pen.lineWidth = wide + more
      pen.stroke()
    }
    disc(BAND.at, BAND.round + more / 2, colour)
  }
  for (let i = 0; i < 5200; i++) { // trodden paler in the middle, and swept to the sides
    const { line, wide } = PATHS[i % 3 ? i % PATHS.length : 0]
    const [u, v] = line[Math.floor(random() * line.length)]
    const [x, y] = [u + (random() - 0.5) * wide, v + (random() - 0.5) * 5]
    if (trodden(x, y, -0.35)) disc([x, y], 0.1 + random() * 0.4, random() < 0.5 ? 'rgba(214,202,180,.07)' : 'rgba(92,82,66,.05)')
  }
  for (let i = 0; i < 900; i++) {
    const [a, r] = [random() * 6.3, 5.5 + random() * 6.2]
    disc([BAND.at[0] + Math.sin(a) * r, BAND.at[1] + Math.cos(a) * r], 0.15 + random() * 0.4, random() < 0.5 ? 'rgba(214,202,180,.08)' : 'rgba(92,82,66,.06)')
  }
  disc(SWING.at, SWING.sand, '#c2a77c')
  for (const x of [-2.1, 0, 2.1]) for (let i = 0; i < 40; i++) { // hollows under the seats
    const t = (random() - 0.5) * 2.6
    disc([SWING.at[0] + x * Math.cos(SWING.turn) + t * Math.sin(SWING.turn), SWING.at[1] - x * Math.sin(SWING.turn) + t * Math.cos(SWING.turn)], 0.24 + random() * 0.3, 'rgba(112,86,54,.07)')
  }
  for (const bed of BEDS) disc(bed, 2.05, '#43372a')
  // where the sky does not reach
  for (let i = 0; i < 16; i++) shade(pen, BAND.at[0] + Math.sin(i * 0.3927) * 5.4, BAND.at[1] + Math.cos(i * 0.3927) * 5.4, 1.7, 0.22)
  for (let u = -21; u <= 21; u += 2) shade(pen, u, WALL.line + 0.2, 1.6, 0.28)
  for (let v = NORTH; v < SOUTH; v += 2) for (const u of [WEST + 1.5, EAST - 0.8]) shade(pen, u, v, 1.5, 0.25)
  for (let u = 11; u < 47; u += 2) for (const side of [-1, 1]) shade(pen, side * u, SOUTH - 1.6, 1.5, 0.25)
  petals()
  pen.restore()
}
