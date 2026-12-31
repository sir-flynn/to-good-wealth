import type { Site } from '../../maps/site'
import { PAINTS, type Pen, type Square } from '../kit/land/plan'
import { chance } from '../kit/random'
import type { OursKind } from './ours'
import type { Told } from './told'
import type { Standing } from './view'

/** The painting nearest the place, and the wider one. The camera ends in the first and looks out over the second. */
export const NEAR: Square = { x: -160, z: -160, span: 320 }
export const FAR: Square = { x: -1050, z: -1050, span: 2100 }

/** What each kind of ground is painted with, and how much of the picture from the air it leaves to be seen. */
const LAND: readonly (readonly [kind: string, colour: string, cover: number])[] = [
  ['heath', PAINTS.heath, 0.4], ['scrub', PAINTS.scrub, 0.4], ['wood', PAINTS.wood, 0.55], ['field', '#7f8a45', 0.35], ['course', '#6f8a3c', 0.55], ['park', '#64803a', 0.75],
  ['rough', PAINTS.rough, 0.5], ['sand', '#dcc79a', 0.75], ['reef', '#5fa8a0', 0.5], ['village', '#8f8069', 0.3], ['paved', '#a59884', 0.8], ['parking', '#837a72', 0.85],
  ['fairway', PAINTS.fairway, 0.9], ['tee', PAINTS.tee, 0.9], ['green', PAINTS.green, 1], ['bunker', PAINTS.bunker, 1], ['tennis', '#8a5f45', 0.95], ['pool', '#5fb8c4', 1],
]
const [ROAD, LANE] = [2.5, 1.2]
const STREET = 7
/** What is laid under and before a building of ours. */
const YARD: Partial<Record<OursKind, { colour: string; reach: number }>> = {
  villa: { colour: '#b3a07f', reach: 27 }, estate: { colour: '#b7a37e', reach: 21 }, cabin: { colour: '#8a745a', reach: 11 }, camp: { colour: '#b39367', reach: 27 }, barn: { colour: '#9a8262', reach: 21 }, jet: { colour: '#8f8981', reach: 62 },
}

/** Specks of grass and stone that no map tells of, thinner towards the edges, as the picture from the air is a blur so near. */
function tufts(pen: Pen) {
  const random = chance(23)
  const TINTS = ['86,92,44', '122,116,66', '64,72,38', '178,160,116', '150,132,92']
  for (let i = 0; i < 9000; i++) {
    const [far, turn] = [Math.sqrt(random()) * 150, random() * Math.PI * 2]
    pen.fillStyle = `rgba(${TINTS[Math.floor(random() * TINTS.length)]},${((0.16 + random() * 0.3) * Math.min(1, (152 - far) / 60)).toFixed(3)})`
    pen.beginPath()
    pen.ellipse(Math.cos(turn) * far, Math.sin(turn) * far, 0.15 + random() ** 3 * 1.1, 0.12 + random() ** 3 * 0.7, random() * 3, 0, Math.PI * 2)
    pen.fill()
  }
}

/** Paints a square of the ground from the outlines of the map, clear where nothing is known so that the maps show through. */
export function paintPlain(pen: Pen, size: number, square: Square, site: Site, told: Told, { own, others, way }: Pick<Standing, 'own' | 'others' | 'way'>) {
  const { x, z, span } = square
  const near = square === NEAR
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
  if (near) tufts(pen)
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
  for (const [kind, colour, cover] of LAND) {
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
  }
  const lines = site.lines.filter((line) => reaches(line.slice(2)))
  for (const [width, , ...line] of lines) if (width > ROAD) stroke(line, near ? '#a89c89' : '#958b7c', width + (width >= STREET && near ? 4.4 : 1))
  for (const [width, , ...line] of lines) stroke(line, width > ROAD ? '#625c59' : '#b09e84', Math.max(near ? LANE : 2.2, width))
  if (near) for (const [width, , ...line] of lines) if (width >= STREET) {
    pen.setLineDash([3, 4.5])
    stroke(line, 'rgba(232,222,200,.7)', 0.16)
    pen.setLineDash([])
  }
}
