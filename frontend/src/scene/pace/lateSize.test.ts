import { beforeEach, expect, it } from 'vitest'
import { lateSize } from './lateSize'

/** As much of three's renderer as matters here: whatever sets the size of its canvas wipes it. */
class Renderer {
  wiped = 0
  ratio = 1
  domElement = { width: 300, height: 150, style: {} } as HTMLCanvasElement
  getPixelRatio = () => this.ratio
  setPixelRatio = (ratio: number) => { this.setDrawingBufferSize(300, 150, ratio) }
  setSize = (width: number, height: number) => { this.setDrawingBufferSize(width, height, this.ratio) }
  setDrawingBufferSize = (width: number, height: number, ratio: number) => {
    this.wiped++
    this.ratio = ratio
    Object.assign(this.domElement, { width: Math.floor(width * ratio), height: Math.floor(height * ratio) })
  }
}
let gl: Renderer
let late: ReturnType<typeof lateSize>
beforeEach(() => { late = lateSize(gl = new Renderer()) })

it('leaves the picture alone until the next one is drawn, and wipes it once however often the size has changed', () => {
  gl.setPixelRatio(1.5)
  gl.setSize(800, 600)
  gl.setPixelRatio(2)
  gl.setSize(400, 700)
  expect(gl.wiped).toBe(0)
  expect(gl.domElement).toMatchObject({ width: 300, height: 150, style: { width: '400px', height: '700px' } })
  late.settle()
  expect(gl.wiped).toBe(1)
  expect(gl.domElement).toMatchObject({ width: 800, height: 1400 })
})

it('wipes nothing before a picture for which nothing has changed', () => {
  late.settle()
  gl.setSize(400, 300)
  late.settle()
  late.settle()
  expect(gl.wiped).toBe(1)
})

it('gives the renderer back as it was, in the size it was last asked for', () => {
  gl.setSize(400, 300)
  late.end()
  expect(gl.domElement).toMatchObject({ width: 400, height: 300 })
  gl.setSize(500, 300)
  expect(gl.domElement.width).toBe(500)
})
