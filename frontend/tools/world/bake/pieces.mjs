// Reads windows of very large survey pictures kept on open shelves, without fetching the whole of any of them.
import { get } from './net.mjs'

const BLOCK = 256 * 1024

/** What geotiff reads through, so that these files too are only had by way of net.mjs. */
class Remote {
  constructor(address, ask) {
    Object.assign(this, { address, ask, blocks: new Map() })
  }

  get fileSize() { return null }

  /** Whole blocks, side by side ones in one request. */
  async #bring(from, to) {
    const lacking = []
    for (let i = Math.floor(from / BLOCK); i * BLOCK < to; i++) if (!this.blocks.has(i)) lacking.push(i)
    const runs = []
    for (const i of lacking) (runs.at(-1)?.at(-1) === i - 1 && runs.at(-1).length < 16 ? runs.at(-1) : (runs.push([]), runs.at(-1))).push(i)
    await Promise.all(runs.map((run) => {
      const job = get(this.address, { ask: this.ask, headers: { Range: `bytes=${run[0] * BLOCK}-${(run.at(-1) + 1) * BLOCK - 1}` } })
      for (const [n, i] of run.entries()) this.blocks.set(i, job.then((bytes) => bytes.subarray(n * BLOCK, (n + 1) * BLOCK)))
      return job
    }))
    const parts = []
    for (let i = Math.floor(from / BLOCK); i * BLOCK < to; i++) parts.push(await this.blocks.get(i))
    const all = Buffer.concat(parts)
    const start = from - Math.floor(from / BLOCK) * BLOCK
    return all.subarray(start, start + to - from)
  }

  async fetch(slices) {
    const out = []
    for (const { offset, length } of slices) {
      const bytes = await this.#bring(offset, offset + length)
      out.push(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
    }
    return out
  }

  async close() { this.blocks.clear() }
}

/** Null when there is no such file. */
export async function openPiece(address, ask) {
  if (!(await get(address, { ask, missing: true, headers: { Range: 'bytes=0-15' } }))) return null
  const { GeoTIFF } = await import('geotiff')
  const source = new Remote(address, ask)
  const file = await GeoTIFF.fromSource(source)
  return { file, close: () => source.close() }
}

/** The coarsest of its pictures that is still as fine as `across` dots over the whole of it. */
export async function pictureFor({ file }, across) {
  let best = await file.getImage(0)
  for (let i = 1; i < (await file.getImageCount()); i++) {
    const image = await file.getImage(i)
    if (image.getWidth() >= across && image.getWidth() < best.getWidth()) best = image
  }
  return best
}

/** One band of whole numbers from x, y, held to the edges of the picture. */
export async function readWindow(image, x, y, width, height) {
  const window = [Math.max(0, x), Math.max(0, y), Math.min(image.getWidth(), x + width), Math.min(image.getHeight(), y + height)]
  const [left, top, right, bottom] = window
  if (right <= left || bottom <= top) return null
  const dots = await image.readRasters({ window, samples: [0], interleave: true })
  return { left, top, width: right - left, height: bottom - top, dots }
}
