// What the ground is covered with, and how tall its trees stand, read on to a map's own squares.
import { openPiece, pictureFor, readWindow } from './pieces.mjs'

const RAD = Math.PI / 180
/** The kinds of WorldCover that the baker tells apart. 0 is where it has nothing, which is open sea. */
export const KIND = { none: 0, trees: 10, shrub: 20, grass: 30, crops: 40, built: 50, bare: 60, snow: 70, water: 80, marsh: 90, mangrove: 95, moss: 100 }
const TILE = 3 // degrees on a side

const corner = (value, plus, minus, digits) => `${value < 0 ? minus : plus}${String(Math.abs(value)).padStart(digits, '0')}`
export const coverAddress = (south, west) => `https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${corner(south, 'N', 'S', 2)}${corner(west, 'E', 'W', 3)}_Map.tif`

/** `where(x, y)` gives the latitude and longitude of each of `size` by `size` squares, `metres` across each. */
export async function coverOn({ size, metres, where, ask }) {
  const out = new Uint8Array(size * size)
  const tiles = new Map()
  const at = new Float64Array(size * size * 2)
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      const [lat, lng] = where(x, y)
      at[i * 2] = lat
      at[i * 2 + 1] = lng
      const key = `${Math.floor(lat / TILE) * TILE} ${Math.floor(lng / TILE) * TILE}`
      const box = tiles.get(key) ?? tiles.set(key, [90, -90, 180, -180]).get(key)
      box[0] = Math.min(box[0], lat)
      box[1] = Math.max(box[1], lat)
      box[2] = Math.min(box[2], lng)
      box[3] = Math.max(box[3], lng)
    }
  }
  const across = (TILE * 111_320) / metres
  for (const [key, [south, north, west, east]] of tiles) {
    const [low, left] = key.split(' ').map(Number)
    const piece = await openPiece(coverAddress(low, left), ask)
    if (!piece) continue
    const image = await pictureFor(piece, across)
    const wide = image.getWidth()
    const k = wide / TILE
    const top = low + TILE
    const x = Math.floor((west - left) * k)
    const y = Math.floor((top - north) * k)
    const seen = await readWindow(image, x, y, Math.ceil((east - left) * k) - x + 1, Math.ceil((top - south) * k) - y + 1)
    for (let i = 0; seen && i < out.length; i++) {
      const lat = at[i * 2]
      const lng = at[i * 2 + 1]
      if (lat < low || lat >= top || lng < left || lng >= left + TILE) continue
      const px = Math.min(seen.width - 1, Math.max(0, Math.floor((lng - left) * k) - seen.left))
      const py = Math.min(seen.height - 1, Math.max(0, Math.floor((top - lat) * k) - seen.top))
      out[i] = seen.dots[py * seen.width + px]
    }
    await piece.close()
  }
  return out
}

const CANOPY = { zoom: 9, size: 65_536 }
export function quadkey(lat, lng, zoom = CANOPY.zoom) {
  const n = 2 ** zoom
  const s = Math.sin(lat * RAD)
  const x = Math.floor(((lng + 180) / 360) * n)
  const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * n)
  return Array.from({ length: zoom }, (_, i) => ((x >> (zoom - 1 - i)) & 1) + 2 * ((y >> (zoom - 1 - i)) & 1)).join('')
}

/** Tree heights in metres round a spot: read(lat, lng). Gives null where there is no survey. */
export async function canopyNear({ corners, ask }) {
  const n = 2 ** CANOPY.zoom * CANOPY.size
  const dot = (lat, lng) => {
    const s = Math.sin(lat * RAD)
    return [((lng + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * n]
  }
  const xs = corners.map(([lat, lng]) => dot(lat, lng)[0])
  const ys = corners.map(([lat, lng]) => dot(lat, lng)[1])
  const [west, east, north, south] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(Math.floor)
  const seen = []
  for (let ty = Math.floor(north / CANOPY.size); ty <= Math.floor(south / CANOPY.size); ty++) {
    for (let tx = Math.floor(west / CANOPY.size); tx <= Math.floor(east / CANOPY.size); tx++) {
      const key = Array.from({ length: CANOPY.zoom }, (_, i) => ((tx >> (CANOPY.zoom - 1 - i)) & 1) + 2 * ((ty >> (CANOPY.zoom - 1 - i)) & 1)).join('')
      const piece = await openPiece(`https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/${key}.tif`, ask)
      if (!piece) continue
      const window = await readWindow(await piece.file.getImage(0), west - tx * CANOPY.size, north - ty * CANOPY.size, east - west + 1, south - north + 1)
      if (window) seen.push({ ...window, left: window.left + tx * CANOPY.size, top: window.top + ty * CANOPY.size })
      await piece.close()
    }
  }
  return seen.length ? (lat, lng) => {
    const [x, y] = dot(lat, lng).map(Math.floor)
    const part = seen.find(({ left, top, width, height }) => x >= left && y >= top && x < left + width && y < top + height)
    const metres = part ? part.dots[(y - part.top) * part.width + x - part.left] : 0
    return metres > 60 ? 0 : metres // 255 is "not known"
  } : null
}
