import type { Site } from '../../maps/site'
import type { Making } from '../about'
import type { PlaceDetail } from '../detail'
import { paintPlan, type Pen, type Square } from '../kit/land/plan'
import { buffersOf, type Model } from '../kit/parts'
import { drawLeaves, SHEET } from '../kit/plants/leafSheet'
import type { Stood } from '../plain/skyline'
import { arrange } from './arrange'

export interface Dots { width: number; height: number; dots: Uint8Array<ArrayBuffer> }
/** One piece of a place, small enough to hand to the graphics card in one go. */
export type Piece =
  /** Where somebody arrives and what may be in the way, for a place that is drawn from its pack alone. */
  | { kind: 'stood'; stood: Stood }
  | { kind: 'model'; model: Model }
  /** The sheet of leaves, its bottom row first. */
  | { kind: 'leaves'; sheet: Dots }
  /** Part of a painting of the ground, from the north down. `y` is where it goes. */
  | { kind: 'near' | 'far'; size: number; y: number; strip: Dots }

export type Strip = Extract<Piece, { strip: Dots }>

const DOTS_AT_ONCE = 512 * 1024

const read = (pen: Pen, y: number, width: number, height: number): Dots => {
  const { data } = pen.getImageData(0, y, width, height)
  return { width, height, dots: new Uint8Array(data.buffer as ArrayBuffer) }
}

/** The last row first, as graphics cards have it. */
function turnedOver({ width, height, dots }: Dots): Dots {
  const over = new Uint8Array(dots.length)
  const row = width * 4
  for (let y = 0; y < height; y++) over.set(dots.subarray(y * row, (y + 1) * row), (height - 1 - y) * row)
  return { width, height, dots: over }
}

/** Makes a place a piece at a time, whenever the next is asked for, so that only one painting is ever held. */
export function* makePieces({ build, middle, near, far, paint, plan, stood }: Making, site: Site, detail: PlaceDetail, penFor: (width: number, height: number) => Pen): Generator<Piece> {
  const model = arrange(build(site, detail), middle) // first, as what it builds says where a camera may go
  if (stood) yield { kind: 'stood', stood }
  yield { kind: 'model', model }
  const sheet = penFor(SHEET.width, SHEET.height)
  drawLeaves(sheet)
  yield { kind: 'leaves', sheet: turnedOver(read(sheet, 0, SHEET.width, SHEET.height)) }
  const size = detail.plan
  const paintings: ['near' | 'far', Square, ((pen: Pen) => void)?][] = [['near', near, paint], ['far', far]]
  for (const [kind, square, then] of paintings) {
    const pen = penFor(size, size)
    if (plan) plan(pen, size, square)
    else paintPlan(pen, size, square, site, then)
    const deep = Math.floor(DOTS_AT_ONCE / size)
    for (let y = 0; y < size; y += deep) yield { kind, size, y, strip: read(pen, y, size, Math.min(deep, size - y)) }
  }
}

export function buffersIn(piece: Piece): ArrayBuffer[] {
  if (piece.kind === 'model') return buffersOf(piece.model)
  if (piece.kind === 'stood') return [] // the worker goes on using it, and it is small
  return [(piece.kind === 'leaves' ? piece.sheet : piece.strip).dots.buffer]
}
