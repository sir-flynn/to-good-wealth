import { type Mesh, PerspectiveCamera, Vector3, WebGLRenderer } from 'three'
import { breathe } from '../../src/world/maps/breathe'
import { catalogue, filesFor, placesReady } from '../../src/world/maps/catalogue'
import { createMapStore, type MapStore } from '../../src/world/maps/store'
import { createUnpacker } from '../../src/world/maps/unpacker'
import { createUploader } from '../../src/world/maps/upload'
import { DETAILS, type DetailName } from '../../src/world/places/detail'
import type { Mood } from '../../src/world/places/light/moods'
import { builtPlaces, createPlace, METRES, type Place } from '../../src/world/places/place'
import { madeUp } from '../../src/world/places/plain/fixtures'
import { TOLD } from '../../src/world/places/plain/told'
import { JOURNEY, poseAt, type Pose, stand, START } from './journey'

/** Shows a place by itself, along the last part of the journey to it, for somebody to look at and for places.mjs to try. */
const canvas = document.querySelector<HTMLCanvasElement>('#screen')!
const controls = document.querySelector<HTMLFormElement>('#controls')!
const wait = document.querySelector<HTMLElement>('#wait')!
const field = <T extends HTMLElement>(name: string) => controls.elements.namedItem(name) as unknown as T
const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
gl.shadowMap.enabled = true
gl.info.autoReset = false // what comes before a picture, for its corners and its water, counts as well
const camera = new PerspectiveCamera()

const broken: string[] = []
document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => broken.push(`${violatedDirective} ${blockedURI}`))
const tasks: number[] = []
new PerformanceObserver((list) => tasks.push(...list.getEntries().map(({ duration }) => Math.round(duration)))).observe({ entryTypes: ['longtask'] })

let store: MapStore | null = null
let place: Place | null = null
/** Holds the water and the flag still for pictures that are compared. */
let clock: number | null = null

/** How far from the middle of its nearest map an invented place stands, in degrees, as most real ones stand a little off it. */
const ASIDE = 0.004

const levels = Object.keys(DETAILS) as DetailName[]
const isLight = (level: DetailName) => level === 'low' || level === 'phone'
const visitable = () => builtPlaces.find((id) => placesReady('fine').includes(id))

/** Makes a place ready afresh, and tells how long it took and whether it ever held the page up. */
async function open(level: DetailName, mood: Mood = 'dusk', id = visitable()) {
  const invented = catalogue.sites.find(({ sources }) => sources.every((source) => source === 'invented'))
  // the invented maps are of no real place, so any can be tried on them, in a town or by a sea that is made up as well
  const pack = invented?.id ?? id
  if (!id || !pack || !placesReady('fine').includes(pack)) return null
  place?.dispose()
  store?.dispose()
  store = createMapStore({ detail: isLight(level) ? 'light' : 'fine', unpacker: createUnpacker(), uploader: createUploader(gl, breathe) })
  const { signal } = new AbortController()
  const { lat, lng, turn, look, width } = filesFor(pack, store.detail)!.site
  await store.prepare(pack, signal)
  await new Promise((resolve) => setTimeout(resolve, 200))
  tasks.length = 0
  const from = performance.now()
  // how long each piece of work took between two pictures, in the order they came
  const pieces: number[] = []
  let began = from
  const timed = async () => {
    pieces.push(Math.round(performance.now() - began))
    await breathe()
    began = performance.now()
  }
  const { entries, maps, site: packed } = store.place(pack)!
  const site = invented ? madeUp({ houses: 60, corners: 6, trees: 120, streets: 40, sea: true }) : packed
  const aside = invented ? ASIDE : 0
  place = await createPlace(gl, { id, site: site!, entries, maps, spot: { lat: lat + aside, lng: lng - aside, turn }, look: { look, width }, detail: DETAILS[level], mood, signal, breathe: timed })
  const ms = Math.round(performance.now() - from)
  await new Promise((resolve) => setTimeout(resolve, 100)) // long tasks are told of late
  return { id, level, ms, longTasks: [...tasks], pieces, triangles: place.triangles, bytes: place.bytes, programs: gl.info.programs?.length }
}

function size(width: number, height: number, ratio = 1) {
  gl.setPixelRatio(ratio)
  gl.setSize(width, height, false)
}

interface Look { moving?: boolean; halo?: boolean }
let seconds = 0
function draw(pose: Pose, { moving = false, halo = true }: Look = {}) {
  if (!place) return null
  stand(camera, pose, place.clip(pose.left), canvas.width, canvas.height)
  place.show({ left: pose.left, height: Math.max(3, pose.eye[1]), seconds: clock ?? seconds, moving })
  if (!halo) place.halo.visible = false
  gl.info.reset()
  place.draw(camera)
  return { triangles: gl.info.render.triangles, calls: gl.info.render.calls }
}
/** Drawn once more after the woods have thinned or filled. */
function settled(pose: Pose, look: Look = {}) {
  draw(pose, look)
  place?.show({ left: pose.left, height: 3, seconds: (clock ?? seconds) + 2, moving: look.moving ?? false })
  return draw(pose, look)
}

/** The place from one of its own views, for places that the approved journey does not lead to. */
function view(name: string, look: Look = {}) {
  const { eye, at, fov } = place!.views[name]
  const turned = new PerspectiveCamera()
  turned.position.copy(eye)
  turned.lookAt(at)
  return settled({ share: 1, left: eye.distanceTo(at), eye: eye.toArray(), turn: turned.quaternion.toArray(), fov, shift: [0, 0] }, look)
}

/** Everything the place is made of, by the name of its finish. */
function finishes(): string[] {
  const found = new Set<string>()
  place!.scene.traverse((thing) => { if ((thing as Mesh).isMesh && thing.userData.finish) found.add(thing.userData.finish) })
  return [...found].sort()
}

/** How far the light in the picture strays from its middle, which is next to nothing where nothing was drawn. */
function variety(): number {
  const context = gl.getContext()
  const [W, H] = [context.drawingBufferWidth, context.drawingBufferHeight]
  const dots = new Uint8Array(W * H * 4)
  context.readPixels(0, 0, W, H, context.RGBA, context.UNSIGNED_BYTE, dots)
  let [sum, squares] = [0, 0]
  for (let i = 0; i < dots.length; i += 4) {
    const light = dots[i] * 0.3 + dots[i + 1] * 0.59 + dots[i + 2] * 0.11
    sum += light
    squares += light * light
  }
  const count = W * H
  return Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2))
}

/** Mean light in the picture round the building, as it was measured in the mock-up. */
function brightness(pose: Pose, look?: Look): number {
  settled(pose, look)
  const context = gl.getContext()
  const [W, H] = [context.drawingBufferWidth, context.drawingBufferHeight]
  const middle = new Vector3(0, 8 / METRES, 0).project(camera)
  const wide = Math.floor(Math.max(40, Math.min(W * 0.8, 360 * H / pose.left)))
  const tall = Math.floor(wide * 0.45)
  const from = (at: number, whole: number, part: number) => Math.max(0, Math.min(whole - part, Math.floor((at + 1) / 2 * whole - part / 2)))
  const dots = new Uint8Array(wide * tall * 4)
  context.readPixels(from(middle.x, W, wide), from(middle.y, H, tall), wide, tall, context.RGBA, context.UNSIGNED_BYTE, dots)
  let sum = 0
  for (let i = 0; i < dots.length; i += 4) sum += dots[i] * 0.3 + dots[i + 1] * 0.59 + dots[i + 2] * 0.11
  return sum / (wide * tall)
}

/** The share of the journey after so many of its eight seconds, as in the mock-up. */
function pacing(t: number): number {
  const [a, b] = [0.13, 0.17]
  const top = 1 / (1 - (a + b) / 2)
  const ramp = (x: number, w: number) => w * ((x / w) ** 3 - (x / w) ** 4 / 2)
  return top * (t < a ? ramp(t, a) : t > 1 - b ? 1 - (a + b) / 2 - ramp(1 - t, b) : t - a / 2)
}

/** Flies the last part of the journey and gives the milliseconds between its pictures. */
function fly(back = false): Promise<number[]> {
  const WHOLE_MS = 8000
  return new Promise((resolve) => {
    const gaps: number[] = []
    let began = 0
    let last = 0
    const step = (now: number) => {
      began ||= now
      if (last) gaps.push(now - last)
      last = now
      const t = Math.min(1, (now - began) / WHOLE_MS + (back ? 0 : 0.55))
      const share = pacing(back ? 1 - t : t)
      seconds = now / 1000
      if (share >= START) draw(poseAt(share), { moving: true, halo: field<HTMLInputElement>('halo').checked })
      if (t < 1 && (!back || share >= START)) return void requestAnimationFrame(step)
      field<HTMLInputElement>('way').value = String((Math.max(START, share) - START) / (1 - START))
      resolve(gaps)
    }
    requestAnimationFrame(step)
  })
}

Object.assign(window, {
  places: { open, view, finishes, variety, fromPack: (id: string) => Object.hasOwn(TOLD, id), invented: () => catalogue.sites.some(({ sources }) => sources.includes('invented')), ids: () => placesReady('fine').filter((id) => builtPlaces.includes(id)), size, draw, settled, brightness, fly, poseAt, JOURNEY, broken, levels, error: () => gl.getContext().getError(), hold: (at: number | null) => { clock = at }, info: () => ({ ...gl.info.memory }), close() {
    place?.dispose()
    store?.dispose()
    place = store = null
    return { ...gl.info.memory }
  }, light: (mood: Mood) => place?.light(mood) },
})

async function look() {
  if (new URLSearchParams(location.search).has('quiet')) return
  const level = field<HTMLSelectElement>('level')
  level.replaceChildren(...levels.map((name) => new Option(name)))
  level.value = 'medium'
  let flying = false
  const fit = () => size(innerWidth, innerHeight, Math.min(devicePixelRatio, 1.5))
  const show = async () => {
    wait.hidden = false
    const told = await open(level.value as DetailName, field<HTMLSelectElement>('mood').value as Mood)
    wait.hidden = Boolean(told)
    wait.textContent = told ? 'Building the place' : 'There are no maps of a place that has been built. npm run world fetches them.'
    controls.hidden = !told
  }
  fit()
  addEventListener('resize', fit)
  await show()
  level.addEventListener('change', show)
  field<HTMLSelectElement>('mood').addEventListener('change', ({ target }) => place?.light((target as HTMLSelectElement).value as Mood))
  for (const [name, back] of [['fly', false], ['leave', true]] as const) {
    field<HTMLButtonElement>(name).addEventListener('click', async () => {
      flying = true
      const gaps = (await fly(back)).sort((a, b) => a - b)
      flying = false
      field<HTMLOutputElement>('told').value = `${gaps.length} pictures, ${Math.round(gaps[gaps.length >> 1])} ms in the middle, ${Math.round(gaps.at(-1)!)} ms at worst`
    })
  }
  const tick = (now: number) => {
    requestAnimationFrame(tick)
    if (flying || !place) return
    seconds = now / 1000
    draw(poseAt(START + Number(field<HTMLInputElement>('way').value) * (1 - START)), { moving: field<HTMLInputElement>('moving').checked, halo: field<HTMLInputElement>('halo').checked })
  }
  requestAnimationFrame(tick)
}
void look()
