import { expect, it } from 'vitest'
import type { Making } from '../about'
import { WHOLE } from '../detail'
import { testSite } from '../fixtures'
import { making } from '../gleneagles/making'
import type { Pen } from '../kit/land/plan'
import { SHEET } from '../kit/plants/leafSheet'
import { buffersIn, makePieces, type Strip } from './pieces'

/** Takes any stroke, and gives back rows that say which they are. */
function setUp(detail = WHOLE, more: Partial<Making> = {}) {
  const sheets: [number, number][] = []
  const strokes: string[] = []
  const penFor = (width: number, height: number) => {
    sheets.push([width, height])
    return new Proxy({}, {
      get: (_, name: string) => (name === 'getImageData'
        ? (_x: number, y: number, w: number, h: number) => {
          const data = new Uint8ClampedArray(w * h * 4)
          for (let row = 0; row < h; row++) data.fill(y + row, row * w * 4, (row + 1) * w * 4)
          return { data }
        }
        : () => { strokes.push(name) }),
      set: () => true,
    }) as Pen
  }
  return { sheets, strokes, pieces: makePieces({ ...making, build: () => ({ shapes: {}, parts: [] }), ...more }, testSite, detail, penFor) }
}

it('gives the model, the leaves and then the paintings from the top down', () => {
  const { pieces, sheets } = setUp()
  const kinds = [...pieces].map((piece) => (piece.kind === 'near' || piece.kind === 'far' ? `${piece.kind} ${piece.y}` : piece.kind))
  expect(kinds).toEqual(['model', 'leaves', ...['near', 'far'].flatMap((which) => Array.from({ length: 19 }, (_, i) => `${which} ${i * 170}`))])
  expect(sheets).toEqual([[SHEET.width, SHEET.height], [3072, 3072], [3072, 3072]])
})

it('covers a painting with its strips, whatever its size', () => {
  for (const plan of [1024, 2048, 3072] as const) {
    const strips = [...setUp({ ...WHOLE, plan }).pieces].filter((piece): piece is Strip => piece.kind === 'near')
    let next = 0
    for (const { y, strip } of strips) {
      expect(y).toBe(next)
      expect(strip.dots).toHaveLength(plan * strip.height * 4)
      next += strip.height
    }
    expect(next).toBe(plan)
  }
})

it('paints nothing before it is asked for', () => {
  const { pieces, sheets } = setUp()
  pieces.next()
  expect(sheets).toEqual([])
})

it('hands the leaves over with their last row first, as the card has it', () => {
  const [, leaves] = setUp().pieces
  expect(leaves.kind === 'leaves' && leaves.sheet.dots[0]).toBe(255)
  expect(buffersIn(leaves)).toHaveLength(1)
})

it('hands over the memory of a real place without copying any of it', () => {
  const [piece] = setUp(WHOLE, { build: making.build }).pieces
  const buffers = buffersIn(piece)
  expect(buffers.length).toBeGreaterThan(100)
  expect(new Set(buffers).size).toBe(buffers.length)
})
