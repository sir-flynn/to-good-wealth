import type { Site } from '../../../maps/site'

/** The part of a canvas the painter uses, on the page or in a worker. */
export type Pen = OffscreenCanvasRenderingContext2D

/** A square of the map: its north-west corner and its side, in metres. */
export interface Square { x: number; z: number; span: number }

export const PAINTS = {
  grass: '#57662f', rough: '#6e7139', wood: '#3a4526', scrub: '#5d6232', heath: '#6d5b4a', fairway: '#6d8c3a', green: '#86ad4c', tee: '#7ea34a', bunker: '#eddcb2',
  village: '#5d7a3b', road: '#5b5653', park: '#77716e', path: '#a3937f', drive: '#6b5f59', kerb: '#8b857a',
}

type Land = Pick<Site, 'areas' | 'holes' | 'lines'>
const [ROAD, MOWN] = [2.5, 14]

/** Paints a square of the ground from the outlines of the map. `then` may paint what is laid out by hand over it. */
export function paintPlan(pen: Pen, size: number, { x, z, span }: Square, { areas, holes = {}, lines }: Land, then?: (pen: Pen) => void) {
  const k = size / span
  pen.setTransform(k, 0, 0, k, -x * k, -z * k)
  pen.fillStyle = PAINTS.grass
  pen.fillRect(x, z, span, span)
  const draw = (line: readonly number[]) => {
    for (let i = 0; i < line.length; i += 2) {
      if (i) pen.lineTo(line[i], line[i + 1])
      else pen.moveTo(line[i], line[i + 1])
    }
  }
  const trace = (line: readonly number[]) => {
    pen.beginPath()
    draw(line)
  }
  /** What is cut out of an outline, such as a clearing in a wood, goes in the same path: by the even-odd rule it is left open. */
  const each = (kind: string, paint: (outline: readonly number[]) => void) => {
    for (const [i, outline] of (areas[kind] ?? []).entries()) {
      trace(outline)
      pen.closePath()
      for (const [of, ...ring] of holes[kind] ?? []) if (of === i) {
        draw(ring)
        pen.closePath()
      }
      paint(outline)
    }
  }
  const fill = (kind: string, colour: string) => each(kind, () => {
    pen.fillStyle = colour
    pen.fill('evenodd')
  })
  const edge = (colour: string, width: number) => {
    pen.strokeStyle = colour
    pen.lineWidth = width
    pen.stroke()
  }
  for (const kind of ['heath', 'village', 'rough', 'wood', 'scrub'] as const) fill(kind, PAINTS[kind])
  each('fairway', (outline) => mow(pen, outline))
  each('fairway', () => edge('#4c5a28', 2.2))
  fill('tee', PAINTS.tee)
  each('green', () => {
    edge('#5f7d33', 3)
    pen.fillStyle = PAINTS.green
    pen.fill('evenodd')
  })
  each('bunker', () => {
    pen.fillStyle = PAINTS.bunker
    pen.fill('evenodd')
    edge('#4f5a2a', 1.1)
  })
  fill('parking', PAINTS.park)
  pen.lineCap = pen.lineJoin = 'round'
  for (const [width, , ...line] of lines) if (width > ROAD) {
    trace(line)
    edge(PAINTS.kerb, width + 0.5)
  }
  for (const [width, , ...line] of lines) {
    trace(line)
    edge(width > ROAD ? PAINTS.road : PAINTS.path, width)
  }
  fill('tennis', '#4d6240')
  then?.(pen)
}

/** A fairway, mown in stripes. */
function mow(pen: Pen, outline: readonly number[]) {
  pen.save()
  pen.fillStyle = PAINTS.fairway
  pen.fill('evenodd')
  pen.clip('evenodd')
  pen.strokeStyle = 'rgba(205,235,130,.22)'
  pen.lineWidth = 7
  const [xs, zs] = [0, 1].map((odd) => outline.filter((_, i) => i % 2 === odd))
  const [left, right, top, foot] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  for (let d = 0; d < right - left + foot - top; d += MOWN) {
    pen.beginPath()
    pen.moveTo(left + d, top)
    pen.lineTo(left + d - (foot - top) * 0.6, foot)
    pen.stroke()
  }
  pen.restore()
}
