import type { DataTexture, WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { describeTown } from '../describe'
import { fullTown } from '../fixtures'
import { fetchAll } from '../fetched'
import { planNamed } from '../plans'
import { FAR, NEAR } from './detail'
import { drawTown } from './town'
import { MOST_BYTES, handOver } from './upload'

/** Remembers what it is given, as a graphics card would. */
function fakeCard() {
  const buffers = new Map<object, Uint8Array>()
  const pictures = new Map<DataTexture, number>()
  const targets = new Map<object, number>()
  const drawnLast = {}
  let using: object | null = drawnLast
  let [bound, sent] = [null as object | null, 0]
  const gl = {
    COPY_WRITE_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, VERTEX_ARRAY_BINDING: 3, createBuffer() { const made = {}; buffers.set(made, new Uint8Array()); return made },
    getParameter: () => using, bindVertexArray(last: object | null) { using = last },
    bindBuffer(target: number, buffer: object | null) {
      if (target === 2) expect(using).toBeNull() // or it would become the index of whatever was drawn last
      if (buffer) { expect(targets.get(buffer) ?? target).toBe(target); targets.set(buffer, target) } // a browser holds a buffer to what it was first bound as
      bound = buffer
    },
    bufferData(_: number, size: number) { buffers.set(bound!, new Uint8Array(size)) },
    bufferSubData(_: number, to: number, from: Uint8Array, at: number, count: number) {
      const each = from.BYTES_PER_ELEMENT
      buffers.get(bound!)!.set(new Uint8Array(from.buffer, from.byteOffset + at * each, count * each), to)
      sent += count * each
    },
    isBuffer: (buffer: object) => buffers.has(buffer), deleteBuffer: (buffer: object) => { buffers.delete(buffer) },
  }
  const renderer = {
    getContext: () => gl, state: { pixelStorei() {} },
    copyTextureToTexture(from: DataTexture, to: DataTexture, _: null, { y }: { y: number }) {
      if (!pictures.has(to)) { pictures.set(to, 0); to.addEventListener('dispose', () => pictures.delete(to)) }
      expect(y).toBe(pictures.get(to))
      pictures.set(to, y + from.image.height)
      sent += from.image.data!.byteLength
    },
  } as unknown as WebGLRenderer
  return { renderer, buffers, pictures, upset: () => using !== drawnLast, take: () => { const was = sent; sent = 0; return was } }
}

it.each([['far', FAR.high], ['near', NEAR.ultra]] as const)('hands over a whole %s town, never much at once, and takes it all back', async (_, detail) => {
  const { renderer, buffers, pictures, take, upset } = fakeCard()
  await fetchAll()
  const drawn = drawTown(describeTown(1, 'canal', fullTown(1)), await planNamed('canal-1'), '#C9704F', detail)
  const { town, step } = handOver(renderer, drawn)
  let [all, done] = [0, false]
  for (let i = 0; i < 200 && !done; i++) {
    done = step()
    const now = take()
    expect(now).toBeLessThanOrEqual(MOST_BYTES)
    all += now
  }
  expect(done).toBe(true)
  expect(upset()).toBe(false)
  const { position, normal, ink, uv, info, index } = drawn.mesh
  const arrays = [position, normal, ink, uv, info, index].map((array) => new Uint8Array(array.buffer))
  expect([...buffers.values()].map(({ length }) => length)).toEqual(arrays.map(({ length }) => length))
  expect([...buffers.values()].map((kept, i) => kept.findIndex((byte, at) => byte !== arrays[i][at]))).toEqual(arrays.map(() => -1)) // none differs
  expect([...pictures.values()]).toEqual([detail.heights, detail.paints])
  expect(all).toBe(arrays.reduce((sum, { length }) => sum + length, 0) + drawn.heights.data.length + drawn.paints.data.length)
  expect(town.bytes).toBeGreaterThanOrEqual(all)
  town.dispose()
  expect([buffers.size, pictures.size]).toEqual([0, 0])
}, 20_000)
