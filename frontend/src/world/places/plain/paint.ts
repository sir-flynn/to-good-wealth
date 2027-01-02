import type { Site } from '../../maps/site'
import { PAINTS, type Pen, type Square } from '../kit/land/plan'
import { wholeNumbers } from '../kit/land/survey'
import { chance } from '../kit/random'
import type { OursKind, Told } from './told'
import type { Standing } from './view'

/** What each kind of ground is painted with, and how much of the picture from the air it leaves to be seen. */
const LAND: readonly (readonly [kind: string, colour: string, cover: number])[] = [
  ['heath', PAINTS.heath, 0.4], ['scrub', PAINTS.scrub, 0.4], ['wood', PAINTS.wood, 0.55], ['field', '#7f8a45', 0.35], ['course', '#6f8a3c', 0.55], ['park', '#64803a', 0.75],
  ['rough', PAINTS.rough, 0.5], ['sand', '#dcc79a', 0.75], ['reef', '#5fa8a0', 0.5], ['village', '#8f8069', 0.3], ['paved', '#a59884', 0.8], ['parking', '#837a72', 0.85],
  ['fairway', PAINTS.fairway, 0.9], ['tee', PAINTS.tee, 0.9], ['green', PAINTS.green, 1], ['bunker', PAINTS.bunker, 1], ['tennis', '#8a5f45', 0.95], ['pool', '#5fb8c4', 1],
]
const [ROAD, LANE] = [2.5, 1.2]
const STREET = 7
/** What is laid under and before a building of ours. */
const YARD: Partial<Record<OursKind, { colour: string; reach: number; /** Lanes that lie wholly in it or come near its middle are left out, as it takes their place. */ swept?: true }>> = {
  villa: { colour: '#b3a07f', reach: 27 }, estate: { colour: '#b7a37e', reach: 21 }, cabin: { colour: '#8a745a', reach: 11 }, camp: { colour: '#b39367', reach: 27 }, barn: { colour: '#9a8262', reach: 21 }, jet: { colour: '#8f8981', reach: 62 },
  chalet: { colour: '#9a8a70', reach: 24 }, institute: { colour: '#b3a88f', reach: 62, swept: true }, park: { colour: '#64803a', reach: 92, swept: true },
}

/** Specks of grass and stone that no map tells of, thinner towards the edges, as the picture from the air is a blur so near. */
function tufts(pen: Pen, TINTS: readonly string[] = ['86,92,44', '122,116,66', '64,72,38', '178,160,116', '150,132,92']) {
  const random = chance(23)
  for (let i = 0; i < 9000; i++) {
    const [far, turn] = [Math.sqrt(random()) * 150, random() * Math.PI * 2]
    pen.fillStyle = `rgba(${TINTS[Math.floor(random() * TINTS.length)]},${((0.16 + random() * 0.3) * Math.min(1, (152 - far) / 60)).toFixed(3)})`
    pen.beginPath()
    pen.ellipse(Math.cos(turn) * far, Math.sin(turn) * far, 0.15 + random() ** 3 * 1.1, 0.12 + random() ** 3 * 0.7, random() * 3, 0, Math.PI * 2)
    pen.fill()
  }
}

/** The soft dark under trees, where the sky does not reach. The sun's own shadows come on top of it. */
export function underTrees(pen: Pen, trees: Int16Array, reaches: (x: number, z: number, r: number) => boolean) {
  for (let i = 0; i < trees.length; i += 6) {
    const [x, z, r] = [trees[i] / 10, trees[i + 1] / 10, Math.max(1.2, trees[i + 4] / 50)]
    if (reaches(x, z, r)) shade(pen, x, z, r * 1.15)
  }
}

export function shade(pen: Pen, x: number, z: number, r: number, dark = 0.34) {
  const fade = pen.createRadialGradient(x, z, r * 0.1, x, z, r)
  fade.addColorStop(0, `rgba(24,22,20,${dark})`)
  fade.addColorStop(0.6, `rgba(24,22,20,${dark * 0.6})`)
  fade.addColorStop(1, 'rgba(24,22,20,0)')
  pen.fillStyle = fade
  pen.fillRect(x - r, z - r, r * 2, r * 2)
}

/** Paints a square of the ground from the outlines of the map, clear where nothing is known so that the maps show through. */
export function paintPlain(pen: Pen, size: number, square: Square, site: Site, told: Told, { own, others, way }: Pick<Standing, 'own' | 'others' | 'way'>) {
  const { x, z, span } = square
  const near = span < 700
  const { base, kinds = {}, road = '#625c59', pavement = near ? '#a89c89' : '#958b7c', tufts: tints } = told.land ?? {}
  const k = size / span
  pen.setTransform(k, 0, 0, k, -x * k, -z * k)
  pen.clearRect(x, z, span, span)
  pen.lineCap = pen.lineJoin = 'round'
  const add = (line: ArrayLike<number>, closed = true) => {
    for (let i = 0; i + 1 < line.length; i += 2) {
      if (i) pen.lineTo(line[i], line[i + 1])
      else pen.moveTo(line[i], line[i + 1])
    }
    if (closed) pen.closePath()
  }
  const reaches = (line: ArrayLike<number>) => {
    let [west, east, north, south] = [Infinity, -Infinity, Infinity, -Infinity]
    for (let i = 0; i + 1 < line.length; i += 2) {
      west = Math.min(west, line[i])
      east = Math.max(east, line[i])
      north = Math.min(north, line[i + 1])
      south = Math.max(south, line[i + 1])
    }
    return east > x - 20 && west < x + span + 20 && south > z - 20 && north < z + span + 20
  }
  const stroke = (line: number[], colour: string, width: number) => {
    pen.beginPath()
    add(line, false)
    pen.strokeStyle = colour
    pen.lineWidth = width
    pen.stroke()
  }
  const glow = (colour: string, reach: number, cover: number, stretch = 1) => {
    pen.save()
    pen.translate(way[0] * reach * 0.12, way[1] * reach * 0.12)
    pen.scale(stretch, stretch)
    const fade = pen.createRadialGradient(0, 0, reach * 0.55, 0, 0, reach)
    const at = (alpha: number) => `${colour}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`
    fade.addColorStop(0, at(cover))
    fade.addColorStop(1, at(0))
    pen.fillStyle = fade
    pen.fillRect(-reach, -reach, reach * 2, reach * 2)
    pen.restore()
  }
  const yard = told.ours && YARD[told.ours]
  if (base) { // the picture from the air is a blur so near, and often the wrong season
    pen.globalAlpha = base[1]
    pen.fillStyle = base[0]
    pen.fillRect(x, z, span, span)
    pen.globalAlpha = 1
  }
  if (near) tufts(pen, tints)
  if (told.home) return void (yard && glow(yard.colour, yard.reach, 0.85))

  // low islands are water to the picture from the air
  const isles = (site.coast ?? []).filter((line) => line.length > 6 && line[0] === line[line.length - 2] && line[1] === line[line.length - 1])
  for (const isle of isles) if (reaches(isle)) {
    pen.beginPath()
    add(isle)
    pen.fillStyle = '#7c8850'
    pen.fill()
    pen.save()
    pen.clip()
    stroke(isle, '#d8c79c', 26)
    pen.restore()
  }
  const crowded = others.filter(({ middle }) => Math.hypot(...middle) < 150).length
  if (near && crowded > 14) glow('#9b8f7c', 158, 0.72)
  for (const [kind, usual, usually] of LAND) {
    const [colour, cover] = kinds[kind] ?? [usual, usually]
    const outlines = site.areas[kind] ?? []
    const holes = site.holes?.[kind] ?? []
    outlines.forEach((outline, i) => {
      if (!reaches(outline)) return
      pen.beginPath()
      add(outline)
      for (const [of, ...ring] of holes) if (of === i) add(ring)
      pen.globalAlpha = cover
      pen.fillStyle = colour
      pen.fill('evenodd')
    })
  }
  pen.globalAlpha = 0.95
  for (const { rings } of site.water) if (reaches(rings[0])) {
    pen.beginPath()
    for (const ring of rings) add(ring)
    pen.fillStyle = '#39485a'
    pen.fill('evenodd')
  }
  pen.globalAlpha = 1
  if (yard) glow(yard.colour, yard.reach, 0.95)
  // the ground beside walls is trodden, and dark where they meet it
  if (near) for (const { outline } of own ? [own, ...others] : others) {
    const ring = outline.flat()
    if (!reaches(ring) || (told.style && outline === own?.outline)) continue
    pen.beginPath()
    add(ring)
    pen.strokeStyle = outline === own?.outline ? '#b5a486' : 'rgba(120,108,92,.8)'
    pen.lineWidth = outline === own?.outline ? 9 : 2.6
    pen.stroke()
    for (const [wide, dark] of [[3.4, 0.05], [2.6, 0.06], [1.9, 0.07], [1.2, 0.09], [0.6, 0.12]]) { // and dark where they meet it
      pen.strokeStyle = `rgba(24,22,20,${dark})`
      pen.lineWidth = wide
      pen.stroke()
    }
  }
  const far = (line: number[]) => line.flatMap((x, i) => (i % 2 ? [] : Math.hypot(x, line[i + 1])))
  /** Metres from the middle to the nearest part of a lane, between its corners too. */
  const nearest = (line: number[]) => Math.min(...line.flatMap((ax, i) => {
    if (i % 2 || i + 3 >= line.length) return []
    const [az, bx, bz] = line.slice(i + 1, i + 4)
    const long = (bx - ax) ** 2 + (bz - az) ** 2
    const t = long ? Math.min(1, Math.max(0, -(ax * (bx - ax) + az * (bz - az)) / long)) : 0
    return Math.hypot(ax + (bx - ax) * t, az + (bz - az) * t)
  }))
  const under = (line: number[]) => yard?.swept && (Math.max(...far(line)) < yard.reach || nearest(line) < yard.reach / 2)
  const lines = site.lines.filter((line) => reaches(line.slice(2)) && !under(line.slice(2)))
  for (const [width, , ...line] of lines) if (width > ROAD) stroke(line, pavement, width + (width >= STREET && near ? 4.4 : 1))
  if (near) for (const [width, , ...line] of lines) if (width >= STREET) stroke(line, 'rgba(30,27,26,.55)', width + 0.4) // the kerb
  for (const [width, , ...line] of lines) stroke(line, width > ROAD ? road : '#b09e84', Math.max(near ? LANE : 2.2, width))
  if (near) for (const [width, , ...line] of lines) if (width >= STREET) {
    pen.setLineDash([3, 4.5])
    stroke(line, 'rgba(232,222,200,.7)', 0.16)
    pen.setLineDash([])
  }
  if (near) underTrees(pen, wholeNumbers(site.trees), (a, b, r) => a > x - r && a < x + span + r && b > z - r && b < z + span + r)
}
