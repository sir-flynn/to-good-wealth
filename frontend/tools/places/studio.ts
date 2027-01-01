import { Color, DataTexture, FloatType, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, PerspectiveCamera, RedFormat, RepeatWrapping, WebGLRenderer } from 'three'
import { Looker } from '../../src/world/journey/hand'
import { breathe } from '../../src/world/maps/breathe'
import { filesFor, type MapEntry } from '../../src/world/maps/catalogue'
import { createMapStore } from '../../src/world/maps/store'
import { createUnpacker } from '../../src/world/maps/unpacker'
import { createUploader, type LoadedMap } from '../../src/world/maps/upload'
import { countryOf } from '../../src/world/places/built/countries'
import type { Country } from '../../src/world/places/built/kind'
import { heightOf, HALVES, standIn } from '../../src/world/places/built/standIn'
import { DETAILS, type DetailName } from '../../src/world/places/detail'
import type { View } from '../../src/world/places/kit/view'
import type { Mood } from '../../src/world/places/light/moods'
import { createPlace, METRES, type Place } from '../../src/world/places/place'

/** Shows one place built by hand on its true land, or without any map on land that stands in for it. tools/studio.mjs drives it. */
const canvas = document.querySelector<HTMLCanvasElement>('#screen')!
const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
gl.shadowMap.enabled = true
gl.info.autoReset = false // what comes before a picture, for its corners and its water, counts as well
const camera = new PerspectiveCamera()
let place: Place | null = null
/** Holds the water and the flags still. */
const CLOCK = 9.5654
const [ACROSS, HILLS] = [64, 128]

/** Three maps of nothing but the colour of the country, which the ground is laid over. */
function plainMaps(country: Country): { entries: MapEntry[]; maps: LoadedMap[] } {
  const { r, g, b } = new Color(country.colour ?? '#5f6d3a').convertLinearToSRGB()
  const height = heightOf(country)
  const flat = new Uint8Array(ACROSS * ACROSS * 4).fill(128)
  const maps = HALVES.map((half): LoadedMap => {
    const dots = new Uint8Array(ACROSS * ACROSS * 4)
    const metres = new Float32Array(HILLS * HILLS)
    for (let i = 0; i < ACROSS * ACROSS; i++) {
      const shade = 0.86 + 0.28 * (Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1)
      dots.set([r * 255 * shade, g * 255 * shade, b * 255 * shade, 127].map((value) => Math.min(255, value)), i * 4)
    }
    for (let j = 0; j < HILLS; j++) for (let i = 0; i < HILLS; i++) metres[j * HILLS + i] = height(((i + 0.5) / HILLS * 2 - 1) * half, ((j + 0.5) / HILLS * 2 - 1) * half)
    const picture = (data: Uint8Array<ArrayBuffer>) => {
      const texture = new DataTexture(data, ACROSS, ACROSS)
      Object.assign(texture, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, needsUpdate: true })
      return texture
    }
    const land = new DataTexture(metres, HILLS, HILLS, RedFormat, FloatType)
    Object.assign(land, { minFilter: NearestFilter, magFilter: NearestFilter, needsUpdate: true })
    return { look: picture(dots), lie: picture(flat), land, cloud: null, bytes: 0, dispose() {} }
  })
  const entries = HALVES.map((half, i): MapEntry => ({ id: `stand-in-${i}`, file: '', bytes: 0, lat: 0, lng: 0, turn: 0, sources: [], detail: 'fine', level: i + 4, half, steep: 1 }))
  return { entries, maps }
}

interface Ask { id: string; level: DetailName; lat: number; /** Whether its true maps are there. */ mapped: boolean; look?: number; width?: number }
async function open({ id, level, lat, mapped, look, width }: Ask) {
  place?.dispose()
  const from = performance.now()
  const { signal } = new AbortController()
  const wanted = { id, detail: DETAILS[level], signal, breathe }
  if (mapped) {
    const store = createMapStore({ detail: level === 'low' || level === 'phone' ? 'light' : 'fine', unpacker: createUnpacker(), uploader: createUploader(gl, breathe) })
    const files = filesFor(id, store.detail)
    if (!files) throw new Error(`There are no maps of "${id}" in that folder`)
    await store.prepare(id, signal)
    const { entries, maps, site } = store.place(id)!
    const { site: { lat: north, lng, turn, look: way, width: wide } } = files
    place = await createPlace(gl, { ...wanted, site: site!, entries, maps, spot: { lat: north, lng, turn }, look: { look: way, width: wide } })
  } else {
    const country = await countryOf(id)
    const { entries, maps } = plainMaps(country)
    // the maps stand in the middle of the sea; only the latitude is asked for, for the sake of the sun
    place = await createPlace(gl, { ...wanted, site: standIn(country), entries: entries.map((entry) => ({ ...entry, lat })), maps, spot: { lat, lng: 0, turn: 0 }, look: { look, width } })
  }
  return { ms: Math.round(performance.now() - from), views: Object.keys(place.views), triangles: place.triangles, bytes: place.bytes }
}

/** Seconds after which a hand has come to rest. */
const ARRIVED = 10
let mood: Mood = 'dusk'
interface Shot { name: string; /** Degrees round and up by hand, and how much nearer. */ turn: number; tilt: number; zoom: number }
function draw({ name, turn, tilt, zoom }: Shot, wanted: Mood, width: number, height: number) {
  const now = place!
  if (wanted !== mood) now.light(mood = wanted)
  gl.setPixelRatio(1)
  gl.setSize(width, height, false)
  const aspect = width / height
  const view: View = now.viewOf(name, aspect)
  const looker = new Looker(view, now.hand, now.groundAt)
  if (turn || tilt || zoom !== 1) {
    looker.turn(turn, tilt)
    looker.zoom(zoom)
    looker.step(ARRIVED)
  }
  looker.aspect = aspect
  const { position, quaternion, fov, at } = looker.sight()
  const left = position.distanceTo(at)
  camera.position.copy(position).divideScalar(METRES)
  camera.quaternion.copy(quaternion)
  const [near, far] = now.clip(left)
  Object.assign(camera, { fov, near, far, aspect })
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const began = performance.now()
  const picture = (seconds: number, moving: boolean) => {
    now.show({ left, height: Math.max(3, position.y), seconds, moving })
    gl.info.reset()
    now.draw(camera)
  }
  picture(CLOCK, false)
  picture(CLOCK + 2, false)
  const { triangles, calls } = gl.info.render
  gl.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)) // waits for the card
  return { triangles, calls, ms: Math.round((performance.now() - began) / 2), under: Math.round((position.y - now.groundAt(position.x, position.z)) * 10) / 10, picture: canvas.toDataURL('image/jpeg', 0.92) }
}

/** All the pictures of one go on one sheet, each with its name. */
async function sheet(pictures: { label: string; picture: string }[]) {
  const all = await Promise.all(pictures.map(async ({ picture, label }) => {
    const image = new Image()
    image.src = picture
    await image.decode()
    return { image, label }
  }))
  const [{ image: { width, height } }] = all
  const across = width < height ? 7 : all.length < 3 ? all.length : all.length > 9 ? 4 : all.length > 4 ? 3 : 2
  const wide = Math.floor(1960 / across)
  const [high, line] = [Math.round(wide * height / width), 20]
  const page = new OffscreenCanvas(across * wide, Math.ceil(all.length / across) * (high + line))
  const pen = page.getContext('2d')!
  pen.fillStyle = '#eee'
  pen.font = '13px sans-serif'
  all.forEach(({ image, label }, i) => {
    const [x, y] = [i % across * wide, Math.floor(i / across) * (high + line)]
    pen.drawImage(image, x, y, wide - 4, high)
    pen.fillText(label, x + 4, y + high + 14)
  })
  const blob = await page.convertToBlob({ type: 'image/jpeg', quality: 0.88 })
  return new Promise<string>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.readAsDataURL(blob)
  })
}

/** What asks most of the card, the dearest first. */
function parts() {
  const sums = new Map<string, number>()
  place!.scene.traverse((thing) => {
    if (!(thing instanceof Mesh)) return
    const { index, attributes } = (thing as Mesh).geometry
    const triangles = (index?.count ?? attributes.position.count) / 3 * (thing instanceof InstancedMesh ? thing.count : 1)
    sums.set(thing.name, (sums.get(thing.name) ?? 0) + Math.round(triangles))
  })
  return [...sums].map(([name, triangles]) => ({ name, triangles })).sort((a, b) => b.triangles - a.triangles).slice(0, 24)
}

/** Milliseconds a picture takes without the parts whose name has these letters in it, as --parts gives them: what they cost is the difference. */
function without(name: string) {
  const hidden: Mesh[] = []
  place!.scene.traverse((thing) => { if (thing instanceof Mesh && thing.name.includes(name)) hidden.push(thing as Mesh) })
  const layers = hidden.map((mesh) => mesh.layers.mask)
  for (const mesh of hidden) mesh.layers.disableAll()
  const took = pace()
  hidden.forEach((mesh, i) => { mesh.layers.mask = layers[i] })
  return took
}

/** Milliseconds a picture takes on the card: the best of several short runs, as whatever else a computer does only ever makes one longer. */
function pace(runs = 8, count = 8) {
  const pixel = new Uint8Array(4)
  const took = Array.from({ length: runs }, (_, run) => {
    const began = performance.now()
    for (let i = 0; i < count; i++) {
      place!.show({ left: 60, height: 5, seconds: CLOCK + (run * count + i) / 60, moving: true })
      place!.draw(camera)
      gl.getContext().readPixels(0, 0, 1, 1, 6408, 5121, pixel)
    }
    return (performance.now() - began) / count
  })
  return Math.min(...took)
}

Object.assign(window, { studio: { open, draw, pace, without, sheet, parts, error: () => gl.getContext().getError() } })
