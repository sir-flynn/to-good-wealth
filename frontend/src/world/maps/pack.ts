/**
 * How a map or a place's outlines lie in one file, for the page's worker and for the tools that make and check the files. The
 * tools run this file as it is in Node, so it imports nothing.
 *
 * A file is the letters TGWP, the length of its description (4 bytes, least first), the description as JSON, and then its parts
 * one after another, in the order they are described.
 */
export const MAGIC = 'TGWP'
export const VERSION = 1
/** Of a file whose heights are folded, so that a page from before those turns it away instead of drawing nonsense. */
export const FOLDED = 2
/** What no honest file goes past, so that a bad one is turned away before anything is unpacked. */
export const LIMITS = { description: 64 * 1024, file: 4_000_000, width: 4096, height: 4096, grid: 1024, layer: 16_000_000 }

export type Detail = 'fine' | 'light'
export type PictureName = 'colour' | 'water' | 'lights' | 'relief' | 'cloud'
/** Told apart by where they came from, because each has a licence of its own. They are joined only in the browser. */
export type LayerName = 'osm' | 'survey' | 'canopy' | 'footprints'

/** `.webp`, squeezed heights, or squeezed JSON. */
export type Part =
  | { name: PictureName; type: 'picture'; bytes: number; width: number; height: number }
  | { name: 'land'; type: 'heights'; bytes: number; width: number; height: number; /** Metres in one unit. */ step: number; /** See readHeights. */ folded?: true }
  | { name: LayerName; type: 'layer'; bytes: number; sources: string[] }

export interface MapDescription {
  version: number
  kind: 'map'
  id: string
  detail: Detail
  /** 0 for the whole world, then 1 for the widest of a place's own to 6 for the nearest. */
  level: number
  /** Metres from the middle to an edge. */
  half: number
  lat: number
  lng: number
  /** Degrees its top is turned from true north, anticlockwise: 1.5 has a bearing of 358.5 at the top. */
  turn: number
  /** How steep a slope its picture of slopes can hold. */
  steep: number
  /** Metres at the limit of the finer relief. */
  span: number
  sources: string[]
  parts: Part[]
}

export interface SiteDescription {
  version: number
  kind: 'site'
  id: string
  /** The maps the place lies in, the whole world first and then nearer. */
  maps: string[]
  lat: number
  lng: number
  turn: number
  /** Degrees from true north that somebody arriving looks towards. */
  look?: number
  /** Metres across the front that they see, which sets the size of its light from afar. */
  width?: number
  sources: string[]
  /** That of the layers OpenStreetMap had a part in. */
  licence?: { name: string; terms: string; wording: string; layers: string[] }
  parts: Part[]
}

export type Description = MapDescription | SiteDescription

const fail = (why: string): never => { throw new Error(`Not a world file we can use: ${why}`) }
const whole = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= most
const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const words = (value: unknown): value is string[] => Array.isArray(value) && value.every((word) => typeof word === 'string' && word.length > 0)
const NAME = /^[a-z0-9-]{1,64}$/

function checkPart(part: Part) {
  if (!whole(part?.bytes, LIMITS.file)) fail('a part has no proper size')
  if (part.type === 'picture' && !(whole(part.width, LIMITS.width) && whole(part.height, LIMITS.height))) fail(`the picture "${part.name}" is too large`)
  if (part.type === 'heights' && !(whole(part.width, LIMITS.grid) && whole(part.height, LIMITS.grid) && part.step > 0)) fail('its grid of heights is too large')
  if (part.type === 'layer' && !(words(part.sources) && part.sources.length)) fail(`the layer "${part.name}" does not say where it came from`)
  if (!['picture', 'heights', 'layer'].includes(part.type)) fail('it holds something unknown')
}

function check(told: Description) {
  if (told?.version !== VERSION && told?.version !== FOLDED) fail('it is of another version')
  if (!NAME.test(told.id)) fail('its name is not plain')
  if (![told.lat, told.lng, told.turn].every(finite)) fail('it does not say where it is')
  if (!words(told.sources) || !told.sources.length) fail('it does not say where it came from')
  if (!Array.isArray(told.parts) || !told.parts.length || told.parts.length > 16) fail('it has no parts')
  told.parts.forEach(checkPart)
  if (told.version !== (told.parts.some((part) => part.type === 'heights' && part.folded) ? FOLDED : VERSION)) fail('it is of another version')
  if (new Set(told.parts.map(({ name }) => name)).size !== told.parts.length) fail('two parts share a name')
  if (told.kind === 'map') {
    if (!(told.half > 0 && told.steep > 0 && told.span > 0) || ![told.half, told.steep, told.span].every(finite)) fail('its measures are missing')
    if (!Number.isInteger(told.level) || told.level < 0 || told.level > 6 || !['fine', 'light'].includes(told.detail)) fail('its level or detail is unknown')
    const has = told.parts.map(({ name }) => name)
    for (const name of ['colour', 'water', 'lights', 'relief', 'land'] as const) if (!has.includes(name)) fail(`it has no "${name}"`)
  } else if (told.kind === 'site') {
    if (!words(told.maps)) fail('it does not say which maps it lies in')
    if (![told.look, told.width].every((value) => value === undefined || finite(value))) fail('its front is not described properly')
    if (told.parts.some(({ type }) => type !== 'layer')) fail('a place holds only layers')
  } else fail('it is neither a map nor a place')
}

/** Reads the description alone. `size` is that of the whole file, which must be exactly what is described. */
export function describe(start: Uint8Array, size = start.length): { told: Description; from: number } {
  if (size > LIMITS.file) fail('it is too large')
  if (start.length < 8 || String.fromCharCode(...start.subarray(0, 4)) !== MAGIC) fail('it does not begin as one')
  const length = new DataView(start.buffer, start.byteOffset).getUint32(4, true)
  if (length === 0 || length > LIMITS.description || 8 + length > start.length) fail('its description is cut short')
  let told: Description
  try {
    told = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(start.subarray(8, 8 + length)))
  } catch {
    return fail('its description cannot be read')
  }
  check(told)
  const from = 8 + length
  if (from + told.parts.reduce((sum, { bytes }) => sum + bytes, 0) !== size) fail('its size is not what it says')
  return { told, from }
}

/** Every part's bytes by name, still squeezed. Pictures are checked against what they say of themselves, before anything unpacks them. */
export function open(file: Uint8Array): { told: Description; part: Map<string, Uint8Array> } {
  const { told, from } = describe(file)
  const part = new Map<string, Uint8Array>()
  let at = from
  for (const each of told.parts) {
    const bytes = file.subarray(at, (at += each.bytes))
    if (each.type === 'picture') {
      const { width, height } = pictureSize(bytes)
      if (width !== each.width || height !== each.height) fail(`the picture "${each.name}" is ${width} by ${height}, not ${each.width} by ${each.height}`)
    }
    part.set(each.name, bytes)
  }
  return { told, part }
}

/** The size a WebP picture gives for itself, read without unpacking it. Only plain pictures are taken: nothing that moves or carries extras. */
export function pictureSize(b: Uint8Array): { width: number; height: number } {
  const letters = (from: number) => String.fromCharCode(...b.subarray(from, from + 4))
  if (b.length < 30 || letters(0) !== 'RIFF' || letters(8) !== 'WEBP') fail('a picture is not WebP')
  if (letters(12) === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
    return { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff }
  }
  if (letters(12) === 'VP8L' && b[20] === 0x2f) {
    const bits = (b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)) >>> 0
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
  }
  return fail('a picture is of an unknown kind')
}

/**
 * What a height should be, going by those to its left, above it and above to the left. Between the plane through all three and the
 * middle of two, where rough country comes closest.
 */
export const foretold = (left: number, above: number, corner: number) => (3 * (left + above) - 2 * corner) >> 2

/**
 * Undoes the heights: each was kept as what its neighbours do not foretell, low bytes first and then high ones. The `folded` ones were
 * foretold as above, and then written 0, -1, 1, -2, 2 as 0, 1, 2, 3, 4, so that the high bytes of small ones are all alike.
 */
export function readHeights(b: Uint8Array, { width, height, step, folded }: { width: number; height: number; step: number; folded?: true }): Float32Array<ArrayBuffer> {
  const count = width * height
  if (b.length !== count * 2) fail('its heights are cut short')
  const units = new Int16Array(count)
  const metres = new Float32Array(count)
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const kept = b[i] | (b[i + count] << 8)
      const extra = folded ? (kept >> 1) ^ -(kept & 1) : (kept << 16) >> 16
      const left = x ? units[i - 1] : 0
      const above = y ? units[i - width] : 0
      const corner = x && y ? units[i - width - 1] : 0
      units[i] = extra + (!x || !y ? left || above : folded ? foretold(left, above, corner) : left + above - corner)
      metres[i] = units[i] * step
    }
  }
  return metres
}

/** Unsqueezes, and gives up as soon as more comes out than there can honestly be. */
export async function inflate(b: Uint8Array, most: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const pieces: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > most) {
      await reader.cancel().catch(() => {})
      fail('it unpacks to more than it should')
    }
    pieces.push(value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const piece of pieces) {
    all.set(piece, at)
    at += piece.length
  }
  return all
}
