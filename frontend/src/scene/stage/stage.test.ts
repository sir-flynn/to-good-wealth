import { ACESFilmicToneMapping, AgXToneMapping, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { type Act, Stage } from './stage'

const TARGET = { name: 'a target of its own' }
let gl: WebGLRenderer & { target: unknown }
let board: ReturnType<typeof vi.fn<(delta: number) => void>>
let stage: Stage
const seen = () => ({ toneMapping: gl.toneMapping, exposure: gl.toneMappingExposure, autoClear: gl.autoClear, target: gl.target })
const USUAL = { toneMapping: AgXToneMapping, exposure: 1.8, autoClear: true, target: null }

beforeEach(() => {
  gl = { toneMapping: AgXToneMapping, toneMappingExposure: 1.8, autoClear: true, target: null } as unknown as typeof gl
  gl.setRenderTarget = to => { gl.target = to }
  board = vi.fn()
  stage = new Stage()
})
afterEach(() => { vi.restoreAllMocks() })

/** Leaves everything other than it found it. */
const untidy = (withBoard: boolean): Act => ({
  draw(_, delta, drawBoard) {
    Object.assign(gl, { toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.4, autoClear: false, target: TARGET })
    if (withBoard) drawBoard(delta)
    Object.assign(gl, { toneMapping: ACESFilmicToneMapping, target: TARGET })
  },
})

it('draws the board, once a picture, while nobody has the stage', () => {
  stage.paint(gl, 0.016, board)
  expect(board.mock.calls).toEqual([[0.016]])
  expect(stage.boardShown).toBe(true)
})

it('has exactly one act draw each picture, and gives the stage back to the one before', () => {
  const [first, second] = [{ draw: vi.fn() }, { draw: vi.fn() }]
  const leaveFirst = stage.take(first)
  const leaveSecond = stage.take(second)
  stage.paint(gl, 0.016, board)
  expect([first.draw.mock.calls.length, second.draw.mock.calls.length, board.mock.calls.length]).toEqual([0, 1, 0])
  leaveSecond()
  leaveSecond()
  stage.paint(gl, 0.016, board)
  expect([first.draw.mock.calls.length, second.draw.mock.calls.length, board.mock.calls.length]).toEqual([1, 1, 0])
  leaveFirst()
  stage.paint(gl, 0.016, board)
  expect(board).toHaveBeenCalledOnce()
})

it('says whether the board was in the last picture', () => {
  const leave = stage.take(untidy(false))
  expect(stage.boardShown).toBe(true)
  stage.paint(gl, 0.016, board)
  expect(stage.boardShown).toBe(false)
  const leaveOther = stage.take(untidy(true))
  stage.paint(gl, 0.016, board)
  expect(stage.boardShown).toBe(true)
  leaveOther()
  stage.paint(gl, 0.016, board)
  leave()
  expect(stage.boardShown).toBe(true)
})

it('draws the board as it always is, whatever the act has set, and leaves no trace of the act', () => {
  stage.take(untidy(true))
  board.mockImplementation(() => { expect(seen()).toEqual(USUAL) })
  stage.paint(gl, 0.016, board)
  expect(board).toHaveBeenCalledOnce()
  expect(seen()).toEqual(USUAL)
})

it('takes off an act that fails, tells it so, and draws the board in the same picture', () => {
  const complaint = vi.spyOn(console, 'error').mockImplementation(() => {})
  const act = { draw() { gl.autoClear = false; throw new Error('no maps') }, dropped: vi.fn() }
  stage.take(act)
  board.mockImplementation(() => { expect(seen()).toEqual(USUAL) })
  stage.paint(gl, 0.016, board)
  stage.paint(gl, 0.016, board)
  expect(board).toHaveBeenCalledTimes(2)
  expect(act.dropped).toHaveBeenCalledOnce()
  expect(complaint).toHaveBeenCalledOnce()
  expect(stage.boardShown).toBe(true)
})

it('says the board is shown when an act fails over another that hides it', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  stage.take(untidy(false))
  stage.paint(gl, 0.016, board)
  stage.take({ draw() { throw new Error('no maps') } })
  stage.paint(gl, 0.016, board)
  expect(stage.boardShown).toBe(true)
  stage.paint(gl, 0.016, board)
  expect(stage.boardShown).toBe(false)
})

// Two of these would draw two pictures, one over the other, and with none at some level the canvas would draw by itself.
const SOURCES = import.meta.glob<string>('../../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })

it('leaves drawing to the painter alone, at every level', () => {
  const drawers = Object.entries(SOURCES).filter(([, code]) => /\}, ?(?!-)[A-Z_1-9]+\)/.test(code) && code.includes('useFrame(')).map(([file]) => file)
  const above = drawers.filter(file => {
    const name = SOURCES[file].match(/\}, ?(?!-)([A-Z_1-9]+)\)/)![1]
    return Number(SOURCES[file].match(new RegExp(`const ${name} = (\\S+)`))?.[1] ?? name) > 0
  })
  expect(above).toEqual(['./Painter.tsx'])
  expect(SOURCES['../GameCanvas.tsx']).toMatch(/<Painter \/>\s+<Suspense/) // so it goes on drawing while something is awaited
})
