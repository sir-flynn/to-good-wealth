import { DataTexture } from 'three'
import { expect, it, vi } from 'vitest'
import { raiseTown } from '../../../src/scene/town/draw/handOver'
import { compared, keeper } from './measure'

vi.mock('../../../src/scene/town/draw/words', async (original) => ({ ...(await original<typeof import('../../../src/scene/town/draw/words')>()), wordSheet: () => new DataTexture() }))

it('gives the middle of the times beside the quickest quarter', () => {
  const shown = [30, 11, 12, 13, 14, 15, 16, 50]
  expect(compared(shown, [9, 5, 6, 7, 8, 40, 4, 10])).toEqual({ without: { quick: 6, middle: 8 }, towns: { quick: 7, middle: 7 } })
  expect(shown[0], 'and leaves them in their order').toBe(30)
  expect(compared([], [])).toBe('no time could be taken')
})

it('lets go of everything a town had on the graphics card before the next stands there, its two pictures too', () => {
  const stage = keeper()
  const sheet = { size: 1, data: new Uint8Array(4) }
  const mesh = { position: new Int16Array(12), normal: new Int8Array(12), ink: new Uint8Array(12), uv: new Int16Array(6), info: new Int16Array(12), index: new Uint16Array(3), ranges: [], ends: Array<number>(26).fill(3) }
  const { town, light, dispose } = raiseTown({ mesh, heights: sheet, paints: sheet, triangles: 1 }, 5)
  const gone = vi.fn()
  for (const each of [town.geometry, light.uMap.value, light.uPaint.value]) (each as DataTexture).addEventListener('dispose', gone)
  stage.hold(dispose)
  stage.letGo()
  stage.letGo()
  expect(gone).toHaveBeenCalledTimes(3)
})
