// Hands a town that has been drawn to the graphics card a little at a time, so that no picture has to wait for the whole of it.
import {
  BufferGeometry, DataTexture, GLBufferAttribute, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, Sphere, Vector2, Vector3, type BufferAttribute, type PixelFormat, type WebGLRenderer,
} from 'three'
import { whenUnseen } from '../../change/understudy'
import type { Sheet } from './fromAbove'
import type { DrawnTown } from './town'
import { FINE, type Welded } from './weld'

/** Study 4 allows a megabyte in any one picture. Half of that is over sooner than it is noticed. */
export const MOST_BYTES = 512 * 1024

export interface TownOnCard {
  geometry: BufferGeometry
  heights: DataTexture
  paints: DataTexture
  /** What it takes on the graphics card. */
  bytes: number
  dispose(): void
}
export interface HandOver {
  town: TownOnCard
  /** Does one picture's worth, and says whether that was the last of it. */
  step(): boolean
}

/** Room on the card for a picture whose strips are still to come. */
export function roomFor(wide: number, high = wide, format: PixelFormat = RGBAFormat) {
  const texture = new DataTexture(null, wide, high, format)
  Object.assign(texture, { generateMipmaps: true, mipmapsAutoUpdate: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
  texture.source.dataReady = false
  texture.needsUpdate = true
  return texture
}

/** Copies some whole lines of a picture into the room for it, from line `y` on. The smaller copies are made once, with the last of them. */
export function copyStrip(renderer: WebGLRenderer, data: Uint8Array<ArrayBuffer>, to: DataTexture, y: number) {
  const { width, height } = to.image
  const high = data.length / (width * (to.format === RGBAFormat ? 4 : 1))
  to.mipmapsAutoUpdate = y + high === height
  renderer.copyTextureToTexture(new DataTexture(data, width, high, to.format as PixelFormat), to, null, new Vector2(0, y))
}

/** three.js puts these back after each copy. The first time it has to ask the card what they were, which can take longer than a picture, unless it
 * has set them itself: they are always nothing between two copies. */
export function readyToCopy(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  for (const what of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES]) renderer.state.pixelStorei(what, 0)
}

type ToSend = Pick<DrawnTown, 'mesh' | 'heights' | 'paints'>

/** What there will be on the card, and the jobs that put it there. Only the jobs know the numbers themselves, so each is let go of once it is done. */
function sending(renderer: WebGLRenderer, { mesh, heights, paints }: ToSend) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const buffers: WebGLBuffer[] = []
  const jobs: { bytes: number; run(): void }[] = []
  let bytes = 0

  /**
   * Corners go through a binding that three.js never uses, so that nothing it remembers is upset. A browser lets an index be bound as nothing but an
   * index, which belongs to whatever three.js drew last, so that is put aside for a moment.
   */
  const buffer = (array: Welded['position'] | Welded['normal'] | Welded['ink'] | Welded['index'], target: number = gl.COPY_WRITE_BUFFER) => {
    const made = gl.createBuffer()
    buffers.push(made)
    bytes += array.byteLength
    const bound = (use: () => void) => {
      const last = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
      gl.bindVertexArray(null)
      gl.bindBuffer(target, made)
      use()
      gl.bindBuffer(target, null)
      gl.bindVertexArray(last)
    }
    const most = Math.floor(MOST_BYTES / array.BYTES_PER_ELEMENT)
    jobs.push({ bytes: 0, run: () => bound(() => gl.bufferData(target, array.byteLength, gl.STATIC_DRAW)) })
    for (let at = 0; at < array.length; at += most) {
      const count = Math.min(most, array.length - at)
      jobs.push({ bytes: count * array.BYTES_PER_ELEMENT, run: () => bound(() => gl.bufferSubData(target, at * array.BYTES_PER_ELEMENT, array, at, count)) })
    }
    return made
  }
  const picture = ({ size, data }: Sheet) => {
    const texture = roomFor(size)
    bytes += (data.length * 4) / 3
    const rows = Math.min(size, Math.floor(MOST_BYTES / (size * 4)))
    for (let y = 0; y < size; y += rows) {
      const high = Math.min(rows, size - y)
      jobs.push({ bytes: size * high * 4, run: () => copyStrip(renderer, data.subarray(y * size * 4, (y + high) * size * 4), texture, y) })
    }
    return texture
  }

  const corners = mesh.ink.length / 4
  const geometry = new BufferGeometry()
  /** Three.js draws from one of these as it does from any other, for an index too, though its types do not say so. */
  const onCard = (...of: ConstructorParameters<typeof GLBufferAttribute>) => new GLBufferAttribute(...of) as unknown as BufferAttribute
  const attribute = (name: 'position' | 'normal' | 'ink' | 'uv' | 'info', type: number, each: number, normalized = false) =>
    geometry.setAttribute(name, onCard(buffer(mesh[name]), type, each, mesh[name].BYTES_PER_ELEMENT as 1 | 2, corners, normalized))
  attribute('position', gl.SHORT, 4)
  attribute('normal', gl.BYTE, 4, true)
  attribute('ink', gl.UNSIGNED_BYTE, 4, true)
  attribute('uv', gl.SHORT, 2)
  attribute('info', gl.SHORT, 4)
  const wide = mesh.index instanceof Uint32Array
  geometry.setIndex(onCard(buffer(mesh.index, gl.ELEMENT_ARRAY_BUFFER), wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 1, wide ? 4 : 2, mesh.index.length))
  geometry.boundingSphere = new Sphere(new Vector3(0, 8 * FINE, 0), 78 * FINE)

  return { gl, geometry, buffers, jobs, heights: picture(heights), paints: picture(paints), bytes: () => bytes }
}

export function handOver(renderer: WebGLRenderer, drawn: ToSend): HandOver {
  readyToCopy(renderer)
  return stepping(sending(renderer, drawn))
}

/** Away from `drawn`, or what is left here for as long as the town stands would keep all of its corners too. */
function stepping({ gl, geometry, buffers, jobs, heights, paints, bytes }: ReturnType<typeof sending>): HandOver {
  return {
    town: {
      geometry, heights, paints, bytes: bytes(),
      dispose() {
        jobs.length = 0
        whenUnseen(() => { // the picture of the last level may still show it
          geometry.dispose()
          // three.js lets go of those that have been drawn, and knows nothing of the rest
          for (const each of buffers) if (gl.isBuffer(each)) gl.deleteBuffer(each)
          heights.dispose()
          paints.dispose()
        })
      },
    },
    step() {
      let sent = 0
      while (jobs.length && (sent === 0 || sent + jobs[0].bytes <= MOST_BYTES)) {
        const { bytes: size, run } = jobs.shift()!
        run()
        sent += size
      }
      return jobs.length === 0
    },
  }
}
