import { type BufferGeometry, Color, CylinderGeometry, IcosahedronGeometry, Vector3 } from 'three'
import { type Lobe, leaves } from '../../kit/plants/crowns'
import { BARK, DENSE, FIR, FLOWER, LAUREL, LOOSE, MANY, SPRAY, COLUMNS, ROWS } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'

// What grows here and nowhere else in the game, each a shape in metres to be set down many times. `fine` is for what stands near whoever looks.

/** How finely: 0 from afar, 1 on small screens for what stands before the lens, 2 near by, 3 for the one or two within reach of the lens. */
export type Grade = 0 | 1 | 2 | 3
const colour = (hex: string) => new Color(hex)
const [V, N, F] = Array.from({ length: 3 }, () => new Vector3())
/** Where a corner of a drawing lies on the sheet of leaves. */
const on = (cell: number, across: number, up: number) => [(cell % COLUMNS + 0.02 + across * 0.96) / COLUMNS, 1 - (Math.floor(cell / COLUMNS) + 0.98 - up * 0.96) / ROWS] as const

/** A stem that bends as it rises, from one thickness to another, its rings a little uneven, and wider at its foot by as much as `flare` says. */
function stem([foot, top]: readonly [number, number], high: number, way: (t: number) => readonly [x: number, z: number], sides: number, rings: number, rough = 0, flare = 0): BufferGeometry {
  const body = new CylinderGeometry(top, foot, high, sides, rings, true).translate(0, high / 2, 0)
  const { position } = body.attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const t = Math.max(0, y / high)
    const own = (1 + rough * (Math.round(t * rings) % 2 ? 1 : -1)) * (1 + flare * (1 - t) ** 6)
    const [dx, dz] = way(t)
    position.setXYZ(i, x * own + dx, y, z * own + dz)
  }
  body.computeVertexNormals()
  return body
}
const bent = (lean: number, turn: number) => (t: number) => [Math.sin(turn) * lean * t ** 1.8, Math.cos(turn) * lean * t ** 1.8] as const

/** A ball of box, clipped close, a metre in radius about its own middle. */
function ball(plant: Plant, random: () => number, radius: number, y: number, { dark, light, sprays, size, cell, core = 2 }: { dark: string; light: string; sprays: number; size: number; cell: number; core?: number }) {
  const [d, l] = [colour(dark), colour(light)]
  const tone = new Color()
  plant.solid(new IcosahedronGeometry(radius * 0.95, core).translate(0, y, 0), DENSE, (p) => tone.copy(d).lerp(l, 0.42 + 0.3 * (p.y - y) / radius), (p) => N.set(p.x, p.y - y, p.z).normalize())
  for (let i = 0; i < sprays; i++) {
    const t = 1 - 2 * (i + 0.5) / sprays
    const a = i * 2.39996
    const s = Math.sqrt(1 - t * t)
    N.set(Math.cos(a) * s, t, Math.sin(a) * s)
    V.copy(N).multiplyScalar(radius * 0.97)
    V.y += y
    F.copy(N).add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.9))
    plant.spray(V, F, N, size, size, random() * 6.3, cell, tone.copy(d).lerp(l, 0.35 + 0.4 * t + random() * 0.35))
  }
}

export function clipped(grade: Grade): Shape {
  const fine = grade > 1
  const plant = new Plant()
  ball(plant, chance(7), 1, 1, { dark: '#2f4d22', light: '#6f9244', sprays: fine ? 110 : 0, size: 0.34, cell: SPRAY, core: fine ? 2 : 1 })
  return plant.build(1)
}

const ORANGE: Lobe[] = [
  [0, 2.62, 0, 0.84, 0.72], [0.58, 2.36, 0.22, 0.6, 0.5], [-0.55, 2.5, -0.3, 0.62, 0.56], [0.12, 2.3, -0.64, 0.56, 0.48], [-0.16, 2.42, 0.62, 0.58, 0.5], [0.28, 3.08, -0.18, 0.52, 0.44], [-0.34, 3, 0.24, 0.5, 0.42],
]
/** An orange tree: a loose round crown of dark glossy leaves on a forked stem, fruit among them, and some that has dropped. */
export function orange(grade: Grade): Shape {
  const fine = grade > 1
  const plant = new Plant()
  const random = chance(12)
  leaves(plant, random, fine ? ORANGE : ORANGE.slice(0, 5), [30, 76, 190, 470][grade], [0.95, 0.75, 0.47, 0.32][grade], fine ? [LAUREL, LAUREL, LOOSE] : [MANY], fine ? '#27481b' : '#23431a', fine ? '#82ad48' : '#6b9a45', 1.6, { inner: fine ? 0.6 : 0.5, loose: 0.95, core: fine ? 0 : 'block', rough: 0.42 })
  const bark = colour('#8b7c69')
  plant.solid(stem([0.085, 0.062], fine ? 1.7 : 2.3, bent(0.08, 1), fine ? 8 : 5, fine ? 4 : 1, 0.05), BARK, () => bark, undefined, 0.5)
  if (fine) for (const turn of [0.4, 2.5, 4.6]) plant.solid(stem([0.05, 0.025], 1, bent(0.55, turn), 6, 3).translate(0.06, 1.62, 0.03), BARK, () => bark, undefined, 0.5)
  const fruit = (at: Vector3, size: number, tone: Color) => plant.solid(new IcosahedronGeometry(size, grade > 2 ? 2 : 0).translate(at.x, at.y, at.z), DENSE, () => tone, (p) => N.copy(p).sub(at).normalize())
  const n = [3, 8, 20, 30][grade]
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, h] = ORANGE[i % ORANGE.length]
    const [t, a] = [0.5 - 1.3 * random(), i * 2.39996 + random()]
    const s = Math.sqrt(Math.max(0, 1 - t * t))
    const at = new Vector3(x + Math.cos(a) * s * r * 1.07, y + t * h * 1.05, z + Math.sin(a) * s * r * 1.07)
    fruit(at, 0.056 + random() * 0.012, colour('#f58a14').lerp(colour('#ffb02e'), random()).multiplyScalar(1.5))
  }
  if (fine) for (let i = 0; i < 6; i++) fruit(new Vector3(Math.sin(i * 2.4 + 1) * (0.35 + random() * 0.8), 0.13, Math.cos(i * 2.4 + 1) * (0.35 + random() * 0.8)), 0.056, colour('#f0901e').multiplyScalar(1.4))
  const shape = plant.build(1)
  // where no shadows are drawn the low sun would find the courts through the houses, and turn these to gold: they look away from it
  const AWAY = [-0.5, 0.72, 0.48]
  if (!grade) shape.attributes.normal.array.forEach((_, j, all) => { all[j] = AWAY[j % 3] })
  return shape
}

const OLIVE: Lobe[] = [[0.1, 4.1, 0, 1.25, 0.95], [1.35, 3.6, 0.5, 1.05, 0.8], [-1.25, 3.75, -0.5, 1.1, 0.85], [0.35, 3.45, -1.35, 1, 0.75], [-0.4, 3.55, 1.35, 1.05, 0.8], [0.8, 4.75, -0.5, 0.85, 0.62], [-0.65, 4.8, 0.4, 0.9, 0.62], [1.1, 3.05, -1, 0.7, 0.5], [-1.5, 3.05, 0.7, 0.75, 0.52]]
/** An olive some hundreds of years old: three stems grown into one hollow foot, and an open silver crown that one sees through. */
export function olive(grade: Grade): Shape {
  const fine = grade > 1
  const plant = new Plant()
  const random = chance(41)
  const tone = new Color()
  leaves(plant, random, fine ? OLIVE : OLIVE.slice(0, 5), [16, 100, 430, 430][grade], [1.7, 1.15, 0.74, 0.74][grade], fine ? [SPRAY, LOOSE] : [MANY], '#46553a', '#aab596', 3.4, { inner: fine ? 0.5 : 0.45, loose: 1.1, core: fine ? 0 : 'block', rough: 0.4, tip: '#c3ccb0' })
  const [dark, pale] = [colour('#77706a'), colour('#c4beb2')]
  const bark = (p: Vector3) => tone.copy(dark).lerp(pale, 0.25 + 0.5 * Math.abs(Math.sin(p.x * 7 + p.y * 3) * Math.cos(p.z * 8 - p.y * 2)))
  const stems: [number, number, number, number][] = fine ? [[0.34, 0.2, 1, 0.5], [0.3, -0.16, 1.15, 2.7], [0.27, 0.05, 0.95, 4.6]] : [[0.42, 0, 0.5, 1]]
  for (const [thick, off, lean, turn] of stems) plant.solid(stem([thick, thick * 0.4], 3.3, (t) => [off + Math.sin(turn + t * 1.1) * lean * t ** 1.5, off * 0.8 + Math.cos(turn + t * 1.1) * lean * t ** 1.5], fine ? 10 : 6, fine ? 9 : 2, fine ? 0.06 : 0, 0.75), BARK, bark, undefined, 0.5)
  return plant.build(1)
}

/** What makes one palm unlike the next: how high its head stands, how far it leans and where to, and its own run of chance. */
const PALMS = [{ up: 1, lean: 0.35, turn: 1.9, run: 64 }, { up: 1.34, lean: 1.25, turn: 4.4, run: 17 }, { up: 0.76, lean: 0.7, turn: 0.4, run: 90 }] as const

/** A fan palm: a slim stem in a skirt of dead leaves, and a full round head of fans whose tips hang. */
export function fanPalm(grade: Grade, sort = 0): Shape {
  const fine = grade > 1
  const plant = new Plant()
  const { up, lean, turn: to, run } = PALMS[sort]
  const random = chance(run + 3)
  const HEAD = 6 * up
  const way = bent(lean * 0.6, to)
  const [d, l, dry] = [colour('#3e5e27'), colour('#98b45a'), colour('#a0906e')]
  const tone = new Color()
  const fan = (turn: number, rise: number, stalk: number, radius: number, shade: Color, down = 0, blades = fine ? 9 : 5) => {
    const [x, z] = way(1 - down / HEAD)
    const heart = new Vector3(x, HEAD - down, z)
    const out = new Vector3(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise))
    const side = new Vector3(Math.cos(turn), 0, -Math.sin(turn))
    const face = new Vector3().crossVectors(side, out)
    if (face.y < 0) face.negate()
    const root = heart.clone().addScaledVector(out, stalk)
    root.y -= stalk * 0.14
    const light = new Vector3().copy(face).addScaledVector(out, 0.7).normalize()
    const corner = (p: Vector3, x: number, y: number) => plant.corner(p, light, shade, ...on(DENSE, x, y))
    if (!down) for (const s of [-1, 1]) { // the stalk
      corner(heart.clone().addScaledVector(side, 0.03 * s), 0.1, 0.1)
      corner(heart.clone().addScaledVector(side, -0.03 * s), 0.2, 0.1)
      corner(root, 0.15, 0.2)
    }
    const SPREAD = down ? 2.2 : 3.7
    for (let i = 0; i < blades; i++) {
      const t = (i / (blades - 1) - 0.5) * SPREAD
      const long = radius * (1 - 0.08 * Math.abs(t)) * (0.9 + random() * 0.18)
      const half = SPREAD / blades * (fine ? 0.44 : 0.5)
      const at = (a: number, r: number, hang: number) => root.clone().addScaledVector(out, Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r).add(new Vector3(0, -hang, 0))
      const [p, q, tip] = [at(t - half, long * 0.6, 0.04), at(t + half, long * 0.6, 0.04), at(t, long * 0.96, (0.34 + random() * 0.2) * radius)]
      corner(root, 0.5, 0.1)
      corner(p, 0.3, 0.6)
      corner(q, 0.7, 0.6)
      corner(p, 0.3, 0.6)
      corner(tip, 0.5, 0.95)
      corner(q, 0.7, 0.6)
    }
  }
  const many = [11, 14, 30, 30][grade]
  for (let i = 0; i < many; i++) {
    const t = i / (many - 1)
    fan(i * 2.39996 + random() * 0.4, 1.35 - t * 2, 0.62 + 0.5 * Math.sin(t * 2.6) + random() * 0.14, 0.86 + 0.22 * random(), tone.copy(d).lerp(l, 0.85 - t * 0.7 + random() * 0.3).clone())
  }
  const skirt = [3, 5, 16, 16][grade]
  for (let i = 0; i < skirt; i++) fan(i * 2.39996 + 1, -1.28 - 0.16 * random(), 0.16, 0.8 + random() * 0.3, dry.clone().multiplyScalar(0.42 + random() * 0.4), 0.15 + 1.35 * i / skirt, fine ? 4 : 3)
  plant.solid(stem([0.21, 0.13], HEAD, way, fine ? 8 : 5, fine ? 7 : 2, fine ? 0.04 : 0), BARK, (p) => tone.copy(colour('#93826a')).multiplyScalar(0.8 + p.y * 0.04), undefined, 0.5)
  return plant.build(1)
}

/** A climber or a loose shrub: a mound of green two metres across, all but hidden under its flowers. */
function flowering(grade: Grade, lobes: Lobe[], [dark, light]: readonly [string, string], [deep, pale]: readonly [string, string], share: number, run: number): Shape {
  const plant = new Plant()
  const random = chance(run)
  const fine = grade > 0
  leaves(plant, random, lobes, [12, 24, 48][grade], [0.8, 0.55, 0.46][grade], [fine ? LOOSE : MANY], dark, light, 1.6, { inner: 0.8, core: 0, rough: 0.25 })
  const [d, l] = [colour(deep), colour(pale)]
  const tone = new Color()
  const n = Math.round([34, 70, 155][grade] * share)
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, h] = lobes[i % lobes.length]
    const [t, a] = [1 - 1.5 * random(), random() * 6.283]
    const s = Math.sqrt(1 - t * t)
    N.set(Math.cos(a) * s, t, Math.sin(a) * s)
    V.set(x + N.x * r * 0.95, y + N.y * h * 0.95, z + N.z * r * 0.95)
    if (V.y < 0.05) continue
    F.copy(N).add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5))
    const size = [0.42, 0.4, 0.33][grade] * (0.7 + random() * 0.6)
    plant.spray(V, F, N, size, size, random() * 6.3, fine ? LOOSE : MANY, tone.copy(d).lerp(l, random()))
  }
  return plant.build(1)
}
const MOUND: Lobe[] = [[0, 0.7, 0, 0.8, 0.72], [0.55, 0.5, 0.15, 0.55, 0.5], [-0.55, 0.55, -0.1, 0.55, 0.52], [0.05, 0.35, 0.5, 0.5, 0.36]]
export const bougainvillea = (grade: Grade) => flowering(grade, MOUND, ['#25391a', '#5d7a35'], ['#a5125f', '#ee4fa4'], 1.25, 21)
export const plumbago = (grade: Grade) => flowering(grade, MOUND, ['#33502a', '#7f9a56'], ['#7f9fe0', '#c6d6fa'], 0.8, 22)

/** An open white rose that faces `out`: a round of petals, paler at their edges, about a cream heart. */
function bloom(plant: Plant, at: Vector3, out: Vector3, size: number, petals: number) {
  const [edge, heart] = [colour('#fffdf4').multiplyScalar(1.45), colour('#f6ecd0').multiplyScalar(1.3)]
  const across = new Vector3(-out.z, 0, out.x)
  if (across.lengthSq() < 0.01) across.set(1, 0, 0)
  across.normalize()
  const up = new Vector3().crossVectors(out, across)
  const light = out.clone().add(new Vector3(0, 0.5, 0)).normalize()
  const middle = at.clone().addScaledVector(out, size * 0.42)
  const rim = (i: number) => at.clone().addScaledVector(across, Math.cos(i / petals * 6.2832) * size).addScaledVector(up, Math.sin(i / petals * 6.2832) * size).addScaledVector(out, i % 2 ? size * 0.22 : -size * 0.12)
  for (let i = 0; i < petals; i++) {
    plant.corner(middle, light, heart, ...on(DENSE, 0.5, 0.5))
    plant.corner(rim(i), light, edge, ...on(DENSE, 0.44, 0.56))
    plant.corner(rim(i + 1), light, edge, ...on(DENSE, 0.56, 0.56))
  }
}

/** A rose bush: dark leaves, and white roses that are each a few petals about a cream heart. */
export function rose(grade: Grade): Shape {
  const plant = new Plant()
  const random = chance(31)
  const lobes: Lobe[] = [[0, 0.5, 0, 0.5, 0.46], [0.26, 0.38, 0.16, 0.36, 0.34], [-0.28, 0.42, -0.1, 0.36, 0.36]]
  leaves(plant, random, grade ? lobes : [[0, 0.44, 0, 0.56, 0.44]], [12, 44, 56][grade], [0.55, 0.4, 0.33][grade], grade > 1 ? [LAUREL, LOOSE] : grade ? [LOOSE] : [MANY], '#213a1a', '#6b8a42', 1, { inner: 0.76, core: grade ? 0 : 'block', rough: 0.25 })
  const n = [8, 20, 34, 34][grade]
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, h] = lobes[i % 3]
    const [t, a] = [0.95 - 1.25 * (i + 0.5) / n, i * 2.39996]
    const s = Math.sqrt(1 - t * t)
    N.set(Math.cos(a) * s, t, Math.sin(a) * s)
    bloom(plant, new Vector3(x + N.x * r * 1.06, y + t * h * 1.06, z + N.z * r * 1.06), N.clone(), [0.085, 0.07, 0.056, 0.056][grade] * (0.8 + random() * 0.5), grade > 1 ? 6 : 5)
  }
  return plant.build(1)
}

/** An agave: thick blue-green blades that stand out of one root, a metre and a half across. */
export function agave(grade: Grade): Shape {
  const fine = grade > 1
  const plant = new Plant()
  const random = chance(9)
  const n = fine ? 26 : 12
  const [d, l] = [colour('#5f7f72'), colour('#a9c2ad')]
  for (let i = 0; i < n; i++) {
    const [turn, rise] = [i * 2.39996, 0.25 + 1.1 * i / n]
    const long = 0.95 - 0.35 * i / n
    const way = new Vector3(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise))
    const side = new Vector3(Math.cos(turn), 0, -Math.sin(turn))
    const light = new Vector3().crossVectors(way, side)
    if (light.y < 0) light.negate()
    const tone = d.clone().lerp(l, 0.2 + random() * 0.6)
    const at = (along: number, wide: number, lift = 0) => new Vector3(0, 0.05 + lift, 0).addScaledVector(way, along * long).addScaledVector(side, wide)
    const face = (...points: Vector3[]) => points.forEach((p, k) => plant.corner(p, light, k === 2 && p.distanceTo(at(1, 0)) < 0.01 ? tone.clone().multiplyScalar(0.55) : tone, ...on(DENSE, 0.3 + (k % 2) * 0.3, 0.2 + k * 0.2)))
    face(at(0, -0.05), at(0, 0.05), at(0.45, 0.095, -0.02))
    face(at(0, -0.05), at(0.45, 0.095, -0.02), at(0.45, -0.095, -0.02))
    face(at(0.45, -0.095, -0.02), at(0.45, 0.095, -0.02), at(1, 0))
  }
  return plant.build(1)
}

/** A clump of lavender in flower: a low grey cushion and its spikes. */
export function lavender(grade: Grade): Shape {
  const fine = grade > 0
  const plant = new Plant()
  const random = chance(15)
  leaves(plant, random, [[0, 0.22, 0, 0.42, 0.22]], [7, 12, 20][grade], 0.36, [fine ? FIR : MANY], '#5d6b4c', '#a3ad86', 0.5, { core: 0, inner: 0.8 })
  const tone = new Color()
  for (let i = 0; i < [10, 20, 25][grade]; i++) {
    const [a, r] = [i * 2.39996, 0.42 * Math.sqrt(random())]
    V.set(Math.cos(a) * r * 1.25, 0.46 + random() * 0.14, Math.sin(a) * r * 1.25)
    N.set(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5).normalize()
    F.set(Math.cos(a + 1.2), 0.15, Math.sin(a + 1.2))
    plant.spray(V, F, N, [0.17, 0.17, 0.13][grade], 0.34, (random() - 0.5) * 0.5, FLOWER, tone.copy(colour('#6a55a8')).lerp(colour('#a793d8'), random()))
  }
  return plant.build(1)
}

/** The crown of a vine, flat on the laths it grows over. */
export function vine(grade: Grade): Shape {
  const fine = grade > 1
  const plant = new Plant()
  leaves(plant, chance(18), [[0, 0.3, 0, 1, 0.24], [0.5, 0.28, 0.3, 0.6, 0.26], [-0.5, 0.24, -0.3, 0.6, 0.24]], fine ? 90 : 16, fine ? 0.4 : 0.9, [fine ? LOOSE : MANY], '#2f4a1c', '#8aa648', 0.7, { inner: 0.8, core: 0, rough: 0.2 })
  return plant.build(1)
}


/** Climbing roses over an arch three metres wide and as high: leaves along both legs and over the top, looser where they hang, and the roses on them. */
export function garland(grade: Grade): Shape {
  const fine = grade > 0
  const plant = new Plant()
  const random = chance(57)
  const [d, l] = [colour('#223b1b'), colour('#6f8e45')]
  const tone = new Color()
  const LEG = 1.5
  const whole = LEG * 2 + Math.PI * 1.52
  /** A spot along the arch, from one foot to the other, and the way out from it. */
  const along = (s: number) => {
    if (s < LEG) return [-1.52, s, -1, 0.1]
    if (s > whole - LEG) return [1.52, whole - s, 1, 0.1]
    const a = (s - LEG) / 1.52
    return [-Math.cos(a) * 1.52, LEG + Math.sin(a) * 1.52, -Math.cos(a), Math.sin(a)]
  }
  const n = [44, 110, 230][grade]
  const roses = [14, 30, 46][grade]
  for (let i = 0; i < n + roses; i++) {
    const flower = i >= n
    const s = (flower ? (i - n + random()) / roses : (i + random()) / n) * whole
    const [x, y, ox, oy] = along(s)
    const thick = (0.2 + 0.13 * Math.sin(s * 3.1) + 0.1 * Math.sin(s * 7.3 + 1)) * (flower ? 1.25 : 1)
    const a = random() * 6.283
    N.set(ox * Math.cos(a), oy * Math.cos(a) + 0.15, Math.sin(a) * 1.3).normalize()
    V.set(x + N.x * thick, Math.max(0.1, y + N.y * thick), N.z * (thick + 0.14))
    if (flower) {
      bloom(plant, V.clone(), N.clone(), (fine ? 0.058 : 0.09) * (0.8 + random() * 0.5), grade > 1 ? 6 : 5)
      continue
    }
    F.copy(N).add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5))
    const size = [0.62, 0.44, 0.34][grade] * (0.75 + random() * 0.5)
    plant.spray(V, F, N, size, size, random() * 6.3, fine ? LOOSE : MANY, tone.copy(d).lerp(l, 0.2 + random() * 0.8))
  }
  return plant.build(1)
}

/** A date palm some nine metres high: a leaning stem ringed by old leaf scars, dead feathers under the head, and a full crown whose long feathers rise, arch over and hang. */
export function datePalm(grade: Grade, sort = 0): Shape {
  const fine = grade > 1
  const plant = new Plant()
  const { up, lean, turn: to, run } = PALMS[sort]
  const random = chance(run)
  const HEAD = 7.2 * up
  const bend = bent(lean, to)
  const [x0, z0] = bend(1)
  const [d, l, dry] = [colour('#2f4a1e'), colour('#90a85a'), colour('#9a7d4e')]
  const feather = (turn: number, rise: number, long: number, sag: number, tone: Color, down: number, steps: number, broad: number, droops: number) => {
    const way = new Vector3(Math.sin(turn), 0, Math.cos(turn))
    const side = new Vector3(way.z, 0, -way.x)
    const at = (s: number) => new Vector3(x0, HEAD + 0.15 - down, z0).addScaledVector(way, 0.1 + long * Math.cos(rise) * s * (1 - 0.14 * sag * s)).add(new Vector3(0, long * (Math.sin(rise) * s - sag * s * s), 0))
    const wide = (x: number) => broad * Math.sin(Math.PI * (0.1 + x * 0.86)) ** 0.55
    // two rows of leaflets along the rib: like an open book when young, and hanging when old
    for (const s of [-1, 1]) for (let j = 0; j < steps; j++) {
      const [p, q] = [j / steps, (j + 1) / steps]
      const corner = (x: number, out: number) => {
        V.copy(at(x)).addScaledVector(side, s * out * wide(x))
        V.y += out * wide(x) * droops
        N.copy(way).multiplyScalar(0.45).addScaledVector(side, s * 0.3).add(new Vector3(0, 0.85, 0)).normalize()
        plant.corner(V, N, tone, (FIR % COLUMNS + 0.5 + s * out * 0.48) / COLUMNS, 1 - (Math.floor(FIR / COLUMNS) + 0.99 - x * 0.98) / ROWS)
      }
      for (const [x, out] of [[p, 0], [p, 1], [q, 1], [p, 0], [q, 1], [q, 0]]) corner(x, out)
    }
  }
  const many = [16, 26, 44, 44][grade]
  for (let i = 0; i < many; i++) {
    const t = i / (many - 1)
    const tone = d.clone().lerp(l, 0.8 - t * 0.62 + random() * 0.3)
    feather(i * 2.39996 + random() * 0.5, 1.42 - t * 1.75 + (random() - 0.5) * 0.2, 3 + random() * 0.8 - t * 0.25, 0.42 + 0.3 * random() + 0.22 * Math.sin(t * 3), tone, t * 0.4, fine ? 4 : 2, fine ? 0.47 : 0.62, 0.34 - 0.85 * t)
  }
  const dead = [0, 4, 11, 11][grade]
  for (let i = 0; i < dead; i++) feather(i * 2.39996 + 0.7, -1.1 - 0.3 * random(), 1.5 + random() * 0.7, 0.14, dry.clone().multiplyScalar(0.6 + random() * 0.5), 0.55 + 0.5 * random(), 2, 0.3, -0.5)
  const [foot, grey, tone] = [colour('#8a7358'), colour('#b09a7c'), new Color()]
  plant.solid(stem([0.25, 0.17], HEAD, bend, fine ? 9 : 5, fine ? 14 : 2, fine ? 0.07 : 0), BARK, (p) => tone.copy(foot).lerp(grey, 0.5 + 0.5 * Math.sin(p.y * 12)).multiplyScalar(0.8 + 0.25 * p.y / HEAD), undefined, 0.5)
  plant.solid(new CylinderGeometry(0.38, 0.18, 0.95, fine ? 9 : 5, 1, true).translate(x0, HEAD - 0.3, z0), BARK, () => colour('#8f6f48'), undefined, 0.5)
  return plant.build(1)
}
