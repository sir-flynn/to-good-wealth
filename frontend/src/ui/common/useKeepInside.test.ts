import { afterEach, expect, it, vi } from 'vitest'
import { roomAround, shiftInside } from './useKeepInside'

it('moves a bubble only as far as it needs to go', () => {
  const room = { left: 100, right: 500 }
  expect(shiftInside({ left: 400, right: 640 }, room)).toBe(-148)
  expect(shiftInside({ left: 90, right: 330 }, room)).toBe(18)
  expect(shiftInside({ left: 300, right: 700 }, { left: 280, right: 640 })).toBe(-12) // too wide to fit, so it keeps its beginning
})

afterEach(() => vi.unstubAllGlobals())

it('measures against the sheet that scrolls, not the narrow column within it', () => {
  const box = (overflowY: string, left: number, clientWidth: number, parentElement: unknown = null) =>
    ({ overflowY, clientLeft: 0, clientWidth, parentElement, getBoundingClientRect: () => ({ left }) }) as unknown as HTMLElement
  vi.stubGlobal('getComputedStyle', (element: unknown) => element)
  vi.stubGlobal('document', { documentElement: { clientWidth: 1024 } })
  const column = box('visible', 204, 166, box('auto', 20, 390))
  expect(roomAround(box('visible', 204, 350, column))).toEqual({ left: 20, right: 410 })
  expect(roomAround(box('visible', 204, 350, box('visible', 204, 166)))).toEqual({ left: 0, right: 1024 })
})
