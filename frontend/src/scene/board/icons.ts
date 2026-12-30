import type { SpaceKind } from '../../net/protocol'

type Shape = [mode: 'stroke' | 'fill', path: string]

const ring = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`

/** 100 x 100 line icons, inlaid in the paving. */
const ICONS: Record<SpaceKind, Shape[]> = {
  payday: [['stroke', ring(50, 50, 39)], ['stroke', 'M65 38 C62 25 43 26 43 41 C43 51 49 55 42 70 H67 M35 53 H58']],
  opportunity: [['stroke', 'M10 50 L50 16 L90 50 M22 42 V84 H78 V42'], ['stroke', 'M42 84 V60 H58 V84']],
  splurge: [
    ['stroke', 'M31 10 V90 M16 10 V34 C16 50 46 50 46 34 V10'], ['stroke', 'M68 90 V54'],
    ['fill', 'M64 9 C84 18 87 44 79 61 H64 Z'],
  ],
  market: [['stroke', 'M9 86 H91'], ['fill', 'M17 78 V58 H34 V78 Z M42 78 V38 H59 V78 Z M67 78 V14 H84 V78 Z']],
  bill: [['stroke', 'M23 10 H77 V90 L63.5 80 L50 90 L36.5 80 L23 90 Z'], ['stroke', 'M37 32 H63 M37 50 H63']],
  giving: [['stroke', 'M50 86 C4 56 10 19 33 19 C44 19 50 28 50 37 C50 28 56 19 67 19 C90 19 96 56 50 86 Z']],
  baby: [
    ['stroke', 'M15 44 H82 C82 62 69 70 49 70 C29 70 15 62 15 44 C15 26 28 14 47 14 V44 M82 44 L92 24'],
    ['fill', ring(32, 84, 8)], ['fill', ring(66, 84, 8)],
  ],
  redundancy: [['stroke', 'M11 32 H89 V84 H11 Z M35 32 V16 H65 V32 M11 55 H43 M57 55 H89'], ['stroke', 'M43 49 H57 V62 H43 Z']],
  company: [['stroke', 'M8 84 L37 52 L56 68 L89 24 M58 21 H91 V54']],
  dream: [
    ['stroke', 'M8 70 H92 M28 86 H72'], ['fill', 'M25 60 A25 25 0 0 1 75 60 Z'],
    ['stroke', 'M50 8 V25 M16 22 L27 33 M84 22 L73 33'],
  ],
  setback: [['stroke', 'M10 45 V90 H90 V45 L50 73 Z'], ['stroke', 'M23 53 V10 H77 V53 M38 27 H62 M38 42 H62']], // a letter
  visit: [[
    'fill',
    'M50 6 C55 6 57 13 57 20 V39 L94 61 V70 L57 59 V77 L68 86 V92 L50 87 L32 92 V86 L43 77 V59 L6 70 V61 L43 39 V20 C43 13 45 6 50 6 Z',
  ]],
  deal: [['stroke', 'M22 88 V24 H78 V88 M10 88 H90 M42 88 V70 H58 V88'], ['stroke', 'M38 40 H40 M60 40 H62 M38 54 H40 M60 54 H62']], // a building
  venture: [['stroke', 'M14 80 H86 M21 67 C21 28 79 28 79 67 Z M50 38 V22 M39 22 H61']],
}

const KINDS = Object.keys(ICONS) as SpaceKind[]
const COLUMNS = 4
const ROWS = 4
const LINE = 7.4
/** The dark bed each pale piece is set in, showing as a fine line all round it. */
const BED = 1.5

function drawAtlas(cell: number, ground: string, passes: { colour: string; grow: number }[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = COLUMNS * cell
  canvas.height = ROWS * cell
  // kept off the graphics card, which may quietly refuse a picture this large when it is short of memory
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return canvas
  context.fillStyle = ground
  context.fillRect(0, 0, canvas.width, canvas.height)
  const scale = cell / 100
  for (const { colour, grow } of passes) {
    context.strokeStyle = context.fillStyle = colour
    KINDS.forEach((kind, i) => {
      context.setTransform(scale, 0, 0, scale, (i % COLUMNS) * cell, Math.floor(i / COLUMNS) * cell)
      for (const [mode, path] of ICONS[kind]) {
        const shape = new Path2D(path)
        context.lineWidth = mode === 'stroke' ? LINE + grow * 2 : grow * 2
        if (mode === 'fill') context.fill(shape)
        if (mode === 'stroke' || grow > 0) context.stroke(shape)
      }
    })
  }
  return canvas
}

/** Every icon in one picture, so all the inlays share their textures: where they cover the paving, and pale stone on its bed. */
export const drawIconAtlases = (cell: number) => ({
  cover: drawAtlas(cell, '#000', [{ colour: '#fff', grow: BED }]),
  stone: drawAtlas(cell, '#2a1a38', [{ colour: '#fff', grow: 0 }]),
})

/** The atlas cell for an icon as [u0, v0, u1, v1]. */
export function iconCell(kind: SpaceKind): [number, number, number, number] {
  const i = KINDS.indexOf(kind)
  const u = (i % COLUMNS) / COLUMNS
  const v = 1 - Math.floor(i / COLUMNS) / ROWS
  return [u, v - 1 / ROWS, u + 1 / COLUMNS, v]
}
