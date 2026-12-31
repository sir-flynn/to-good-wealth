import { LIMITS, inflate, open, readHeights, type MapDescription, type Part, type PictureName, type SiteDescription } from './pack'
import { joinLayers, type CanopyLayer, type OsmLayer, type Site, type SurveyLayer } from './site'

/** Fetches and unpacks one file, or gives up one that is under way. */
export type Request = { id: number; url: string; bytes: number; /** Whatever the browser kept of it was no good. */ afresh: boolean } | { id: number; stop: true }

/** A picture in strips from the top, because handing over a large one in a single piece holds the page up. */
export interface Strips { width: number; height: number; strips: ImageBitmap[] }

export interface UnpackedMap {
  told: MapDescription
  pictures: Partial<Record<PictureName, Strips>>
  /** Metres, row by row from the north. */
  heights: Float32Array<ArrayBuffer>
}
export interface UnpackedSite { told: SiteDescription; site: Site }
export type Unpacked = { map: UnpackedMap } | { place: UnpackedSite }
export type Reply = { id: number; unpacked: Unpacked } | { id: number; problem: string }

const busy = new Map<number, AbortController>()

/** Never keeps more than was promised, whatever is sent. */
async function fetchFile({ url, bytes, afresh }: Extract<Request, { url: string }>, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const answer = await fetch(url, { signal, cache: afresh ? 'reload' : 'default' })
  if (!answer.ok || !answer.body) throw new Error(`The map could not be fetched: ${answer.status}`)
  const file = new Uint8Array(bytes)
  const reader = answer.body.getReader()
  let at = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (at + value.length > bytes) {
      await reader.cancel().catch(() => {})
      throw new Error('The map is larger than it should be')
    }
    file.set(value, at)
    at += value.length
  }
  if (at !== bytes) throw new Error('The map is cut short')
  return file
}

/** The colours must reach the graphics card exactly as they were painted, so the browser may not correct them. */
const AS_PAINTED: ImageBitmapOptions = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }
const DOTS_AT_ONCE = 1024 * 1024

async function picture(bytes: Uint8Array): Promise<Strips> {
  const whole = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/webp' }), AS_PAINTED)
  const { width, height } = whole
  const deep = Math.max(1, Math.floor(DOTS_AT_ONCE / width))
  if (deep >= height) return { width, height, strips: [whole] }
  try {
    const strips: ImageBitmap[] = []
    for (let y = 0; y < height; y += deep) strips.push(await createImageBitmap(whole, 0, y, width, Math.min(deep, height - y), AS_PAINTED))
    return { width, height, strips }
  } finally {
    whole.close()
  }
}

async function unpackMap(told: MapDescription, part: Map<string, Uint8Array>): Promise<UnpackedMap> {
  const land = told.parts.find((each): each is Extract<Part, { type: 'heights' }> => each.type === 'heights')!
  const pictures: UnpackedMap['pictures'] = {}
  for (const each of told.parts) if (each.type === 'picture') pictures[each.name] = await picture(part.get(each.name)!)
  return { told, pictures, heights: readHeights(await inflate(part.get('land')!, land.width * land.height * 2), land) }
}

async function unpackSite(told: SiteDescription, part: Map<string, Uint8Array>): Promise<UnpackedSite> {
  const layer = async <T>(name: string): Promise<T | undefined> => {
    const bytes = part.get(name)
    return bytes && JSON.parse(new TextDecoder().decode(await inflate(bytes, LIMITS.layer)))
  }
  const survey = await layer<SurveyLayer>('survey')
  if (!survey) throw new Error('The place has no "survey" layer')
  return { told, site: joinLayers({ osm: await layer<OsmLayer>('osm'), survey, canopy: await layer<CanopyLayer>('canopy') }) }
}

const reply = (message: Reply, transfer: Transferable[] = []) => self.postMessage(message, { transfer })

/** Everything about a map that can be done away from the page and without the graphics card. */
self.addEventListener('message', async ({ data }: MessageEvent<Request>) => {
  const { id } = data
  if ('stop' in data) return busy.get(id)?.abort()
  const stop = new AbortController()
  busy.set(id, stop)
  try {
    const { told, part } = open(await fetchFile(data, stop.signal))
    if (told.kind === 'site') return reply({ id, unpacked: { place: await unpackSite(told, part) } })
    const map = await unpackMap(told, part)
    const pictures = Object.values(map.pictures).flatMap(({ strips }) => strips)
    if (stop.signal.aborted) {
      for (const each of pictures) each.close()
      throw new Error('Nobody is waiting for it any more')
    }
    reply({ id, unpacked: { map } }, [map.heights.buffer, ...pictures])
  } catch (error) {
    reply({ id, problem: error instanceof Error ? error.message : String(error) })
  } finally {
    busy.delete(id)
  }
})
