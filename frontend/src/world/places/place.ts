import { type Mesh, type Object3D, type Camera, InstancedMesh, type Material, PerspectiveCamera, Scene, type WebGLRenderer } from 'three'
import there from 'virtual:world-there'
import { LikeScreen } from '../../scene/stage/likeScreen'
import { breathe as nextPicture } from '../maps/breathe'
import type { MapEntry } from '../maps/catalogue'
import { pictureBytes } from '../maps/memory'
import { isOwn, type Lie, lieOf, type Spot } from '../maps/where'
import type { Site } from '../maps/site'
import type { LoadedMap } from '../maps/upload'
import type { Front } from '../planet/planet'
import type { About, Hand } from './about'
import { assemble } from './assemble'
import type { PlaceDetail } from './detail'
import { about as gleneagles } from './gleneagles/about'
import { asThePlaceDraws, withShadows } from './gl'
import { createFinishes } from './kit/finishes'
import type { NearMap, Nearest } from './kit/finishes/earth'
import type { Ground } from './kit/land/survey'
import { type View, viewFor } from './kit/view'
import { createCorners } from './light/corners'
import { createHalo } from './light/halo'
import { lightPlace } from './light/light'
import { createMirror, mirrorsIn } from './light/mirror'
import { drawPicture } from './light/picture'
import type { Light, Mood } from './light/moods'
import { createThicket } from './light/sight'
import { aboutBuilt } from './built/about'
import { shownOf } from './built/shown'
import { lightOf } from './light/hours'
import { aboutOf, introduce } from './plain/about'
import type { Heights } from './plain/relief'
import { TOLD } from './plain/told'
import type { Look } from './plain/view'
import { createHanger, leafTexture, type Painting } from './load/pictures'
import { piecesOf } from './load/maker'

/** Metres in one unit of a place's scene. Its cameras are set in units; everything else here is in metres. */
export const METRES = 10
/** How long the woods take to thin when a move begins, and to fill again when it ends. */
const WOODS_S = 0.7
/** Pieces of geometry are handed to the card until this much has gone, and then the page draws a picture. */
const BYTES_AT_ONCE = 1_000_000

/** The places that have been built by hand, by the id of their site. All others are drawn from their packs alone. */
const places: Record<string, About & { /** Another place whose building stands here. */ like?: string }> = {
  'the-gleneagles-hotel': gleneagles,
  // so that a page built with the invented maps has somewhere to fly to, and all of the way can be tried where there are no real ones
  ...(there.trial && { 'invented-house': { ...gleneagles, name: 'An invented island', where: 'In the middle of the sea', told: 'Made for testing. There is no such place.', like: 'the-gleneagles-hotel' } }),
}
export const builtPlaces = [...Object.keys(places), ...Object.keys(TOLD)]
/** What a player is told of a place before going there. */
export const aboutPlace = (id: string): Pick<About, 'name' | 'where' | 'told'> | undefined => (Object.hasOwn(places, id) ? places[id] : introduce(id))

export interface Wanted {
  id: string
  site: Site
  /** The maps the place lies in, the widest first, as the store gives them. The last three are used. */
  entries: MapEntry[]
  maps: LoadedMap[]
  /** Where the place is, unless it is in the middle of its nearest map. */
  spot?: Spot
  /** Which way somebody arriving looks, and how much they see. */
  look?: Look
  detail: PlaceDetail
  mood?: Mood
  signal: AbortSignal
  /** Lets the page draw a picture between two pieces of work. */
  breathe?: () => Promise<void>
}

/** Where the journey is just now. */
export interface Going {
  /** Metres from the camera to what it is on its way to. */
  left: number
  /** Metres of the camera above the place's ground floor. */
  height: number
  /** A clock that never stops, for trees that come and go as the camera moves. */
  seconds: number
  /** Another for water, horses and flags. It is held still for somebody who wants less movement. The same as the first unless given. */
  clock?: number
  moving: boolean
}

export interface Place {
  /** One unit is METRES metres: x to the east, z to the south, y up from the ground floor. */
  readonly scene: Scene
  /** Its sky alone, for a camera at its middle, to go behind the planet while the camera is still high. */
  readonly sky: Scene
  readonly exposure: number
  /** The light of its own evening, for the planet round it to match. */
  readonly evening: Light
  /** Its lit windows as they are seen from far above. */
  readonly front: Front
  readonly door: View
  readonly views: Record<string, View>
  /** One of them as it suits a picture so many times as wide as high. */
  viewOf(name: string, aspect: number): View
  readonly hand: Hand
  /** Metres above the ground floor. */
  readonly groundAt: Ground
  /** The nearest and farthest a camera should see from so many metres away, in units. */
  clip(left: number): [near: number, far: number]
  /** Before every picture. */
  show(now: Going): void
  /** Draws the place, or its sky alone, onto whatever is being drawn to, and leaves the renderer as it was. */
  draw(camera: Camera): void
  drawSky(camera: Camera): void
  /** Not in the middle of a move: the shadows are drawn anew. */
  light(mood: Mood): void
  /** The light that catches the camera, for a page that compares pictures with and without it. */
  readonly halo: Object3D
  /** If all of it were in the picture: close to, and from the air. */
  readonly triangles: { whole: number; afar: number }
  /** On the graphics card, its shadows and paintings with it but not the maps. `drawn` is what it draws into before a picture: its mirrors, and the depths and shade of its corners, which grow with the picture. */
  readonly bytes: { shapes: number; pictures: number; drawn: number; shadows: number }
  dispose(): void
}

/** Nothing moved and nothing turned. */
const STRAIGHT: Lie = { x: 0, z: 0, step: [1, 0, 0, 1], ball: null }

const nearest = (entries: MapEntry[], maps: LoadedMap[], lies: Lie[]): Nearest => {
  const three = entries.slice(-3).map(({ half, steep }, i): NearMap => ({ look: maps.slice(-3)[i].look, lie: maps.slice(-3)[i].lie, half, steep, about: lies.slice(-3)[i] }))
  if (three.length < 3 || maps.length !== entries.length) throw new Error('The place lies in too few maps')
  return [three[0], three[1], three[2]]
}

/**
 * Makes a place ready to be drawn without holding the page up: built and painted in a worker, handed over a little at a time, its shaders
 * prepared and its shadows drawn. Rejects if anything fails or it is no longer wanted, and then leaves nothing behind.
 */
export async function createPlace(gl: WebGLRenderer, { id, site, entries, maps, spot = entries[entries.length - 1], look, detail, mood = 'dusk', signal, breathe = nextPicture }: Wanted): Promise<Place> {
  if (!aboutPlace(id)) throw new Error(`Nobody has built "${id}"`)
  const undo: (() => void)[] = []
  const keep = <T extends { dispose(): void }>(thing: T): T => {
    undo.push(() => thing.dispose())
    return thing
  }
  const dispose = () => { for (const each of undo.splice(0).reverse()) each() }
  const rest = async () => {
    await breathe()
    signal.throwIfAborted()
  }

  try {
    const lies = entries.map((map) => (isOwn(map, spot) ? STRAIGHT : lieOf(map, spot)))
    const near = nearest(entries, maps, lies)
    const byHand = Object.hasOwn(places, id)
    let about = byHand ? places[id] : null
    const shown = byHand ? null : await shownOf(id)
    signal.throwIfAborted()
    /** The nearest two maps know the hills better than a survey does. */
    const relief = byHand ? undefined : [1, 2].map((back): Heights => {
      const i = entries.length - back
      const { data, width, height } = maps[i].land.image as { data: Float32Array; width: number; height: number }
      return { data, width, height, half: entries[i].half, lie: lies[i] }
    })
    const told = Object.hasOwn(TOLD, id) ? TOLD[id] : undefined
    const hanger = createHanger(gl, breathe)
    let model, leaves: ReturnType<typeof leafTexture> | undefined
    const paintings: Partial<Record<'near' | 'far', Painting>> = {}
    try {
      await hanger.prepare()
      for await (const piece of piecesOf({ id: about?.like ?? id, site, look, relief, detail }, signal)) {
        await rest()
        if (piece.kind === 'stood') about = shown ? aboutBuilt(id, shown, piece.stood) : aboutOf(id, piece.stood)
        else if (piece.kind === 'model') model = piece.model
        else if (piece.kind === 'leaves') leaves = keep(leafTexture(piece.sheet))
        else {
          const painting = await hanger.hang(piece)
          if (painting) paintings[piece.kind] = keep(painting)
        }
      }
    } finally {
      hanger.dispose()
    }
    if (!about || !model || !leaves || !paintings.near || !paintings.far) throw new Error('The place is not whole')
    await rest()

    const corners = shown && detail.corners ? keep(createCorners()) : null
    const mirror = shown && detail.mirror && about.mirror !== undefined ? keep(createMirror(detail.mirror, about.mirror / METRES)) : null
    const finishes = keep(createFinishes(leaves, near, { near: paintings.near.picture, far: paintings.far.picture, nearSquare: about.near, farSquare: about.far, middle: about.paintingMiddle }, {
      town: shown?.town ?? told?.town, water: shown?.water ?? told?.water, finishes: shown?.finishes, ...(shown && { rich: { washes: shown.washes ?? [], corners }, open: !detail.shadows }), mirror: mirror?.reflection,
    }))
    await rest()
    const assembled = keep(assemble(model, finishes, about.turn))
    await rest()
    const halo = keep(createHalo())
    const scene = new Scene()
    scene.name = id
    assembled.group.scale.setScalar(1 / METRES)
    assembled.group.add(halo.halo)
    scene.add(assembled.group)
    await rest()
    const { air } = about
    const pools = shown ? about.pools.slice(0, detail.pools) : about.pools
    const lights = keep(lightPlace(gl, scene, METRES, { ...about, pools }, detail.shadows, { of: (mood) => lightOf(air, spot.lat, mood), haze: air?.haze }))
    await lights.prepare(mood)
    await rest()
    let light = lights.light(mood)
    finishes.light(light)
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false // nothing here ever moves but in its shader

    const drawn = <T>(work: () => T) => asThePlaceDraws(gl, light.exposure, Boolean(detail.shadows), work)
    const aside = keep(new LikeScreen(1, 1))
    const onto = ({ target }: LikeScreen, work: () => void) => {
      const before = gl.getRenderTarget()
      gl.setRenderTarget(target)
      try {
        work()
      } finally {
        gl.setRenderTarget(before)
      }
    }
    /** Draws where nobody sees it, so that the card has everything to hand. */
    const drawAside = (camera: Camera, what = scene) => onto(aside, () => gl.render(what, camera))
    const drawShadows = () => {
      lights.sun.shadow.needsUpdate = true // three.js forgets it after each time
      const board = gl.shadowMap.type
      const away = new PerspectiveCamera(1, 1, 0.1, 0.2) // the shadows are all that is wanted, so it looks at nothing
      away.position.y = 1e6
      away.updateMatrixWorld()
      drawn(() => withShadows(gl, board, () => drawAside(away)))
    }
    await warm({ gl, scene, sky: lights.sky, meshes: assembled.meshes, halo: halo.halo, drawn, drawAside, drawShadows: detail.shadows ? drawShadows : null, ready: corners && (() => drawn(() => corners.ready(gl, scene))), rest })
    await rest()
    // from the air once, for the plainer shapes
    const above = new PerspectiveCamera(50, 1, 1, 2600)
    above.position.y = 200
    above.lookAt(0, 0, 0)
    above.updateMatrixWorld()
    assembled.thin(2000, 0, detail)
    const lakes = mirrorsIn(assembled.meshes)
    const draw = (camera: Camera, left: number) => drawPicture(gl, { scene, meshes: assembled.meshes, others: [halo.halo, ...lights.dome], corners, mirror, lakes }, camera, left)
    drawn(() => onto(aside, () => draw(above, 2000)))
    await rest()
    // and from where somebody arrives, with all that a picture from near by has
    if (corners || mirror || lakes.length) {
      const { eye, at, fov } = about.door
      const there = new PerspectiveCamera(fov, 1, 0.1, 2600)
      there.position.copy(eye).divideScalar(METRES)
      there.lookAt(at.x / METRES, at.y / METRES, at.z / METRES)
      there.updateMatrixWorld()
      assembled.thin(0, 1, detail)
      drawn(() => onto(aside, () => draw(there, 0)))
      await rest()
    }

    const pictures = pictureBytes(leaves.image.width, leaves.image.height, 'rgba') + paintings.near.bytes + paintings.far.bytes
    let calm = 1
    let before: number | null = null
    let ground: Ground | null = null
    const { front, door, views, upright = {}, hand, groundOf } = about
    const spots = [...Object.values(views), ...Object.values(upright)]
    let [away, passed] = [1, 0]
    const thicket = createThicket(assembled.meshes, spots, METRES)
    return {
      scene, sky: lights.sky, front, door, views, viewOf: (name, aspect) => viewFor(views, upright, name, aspect), hand, halo: halo.halo, triangles: assembled.triangles,
      get bytes() { return { shapes: assembled.bytes, pictures, drawn: (mirror?.bytes ?? 0) + (corners?.bytes ?? 0) + finishes.bytes, shadows: detail.shadows ? pictureBytes(detail.shadows, detail.shadows, 'rgba', false) * 2 : 0 } },
      get exposure() { return light.exposure },
      evening: lightOf(air, spot.lat, 'dusk'),
      groundAt: (x, z) => (ground ??= groundOf(site))(x, z),
      clip: (left) => [Math.max(0.1, Math.min(12, left * 0.002)), 2600],
      show({ left, height, seconds, clock = seconds, moving }) {
        const since = before === null ? 0 : Math.max(0, seconds - before)
        before = seconds
        away = left
        passed = since
        calm = Math.min(1, Math.max(0, calm + (moving ? -1 : 1) * since / WOODS_S))
        assembled.thin(left, calm, detail)
        halo.show(left, light.lit > 0.5)
        lights.haze(height)
        finishes.time(clock)
      },
      draw(camera) {
        thicket.look(camera, away, passed)
        drawn(() => draw(camera, away))
      },
      drawSky(camera) { drawn(() => gl.render(lights.sky, camera)) },
      light(next) {
        light = lights.light(next)
        finishes.light(light)
        scene.updateMatrixWorld() // the sun has moved
        if (!detail.shadows) return
        assembled.thin(0, 1, detail)
        drawShadows()
      },
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}

interface Warming {
  gl: WebGLRenderer
  scene: Scene
  sky: Scene
  meshes: Mesh[]
  halo: Object3D
  drawn<T>(work: () => T): T
  drawAside(camera: Camera, what?: Scene): void
  /** Null where there are none. */
  drawShadows: (() => void) | null
  /** Has made whatever else is drawn before a picture. */
  ready: (() => Promise<void>) | null
  rest(): Promise<void>
}

const bytesOf = ({ geometry }: Mesh) => Object.values(geometry.attributes).reduce((sum, { array }) => sum + array.byteLength, 0)

/** Prepares every shader, and then hands every shape to the card, a few at a time. */
async function warm({ gl, scene, sky, meshes, halo, drawn, drawAside, drawShadows, ready, rest }: Warming) {
  const camera = new PerspectiveCamera(50, 1, 0.1, 2600)
  const waits: Promise<unknown>[] = []
  const known = new Set<string>()
  const others = new Set(gl.info.programs)
  for (const thing of [...meshes, halo as Mesh, ...sky.children as Mesh[]]) {
    // a crowd needs a shader of its own, and another if each of it has its own colour
    const kind = `${(thing.material as Material).uuid} ${thing instanceof InstancedMesh ? (thing.instanceColor ? 2 : 1) : 0}`
    if (known.has(kind)) continue
    known.add(kind)
    waits.push(drawn(() => gl.compileAsync(thing, camera, scene)))
    await rest()
  }
  if (ready) waits.push(ready())
  await Promise.all(waits)
  // three looks up what each shader takes when it first draws with it, and waits for the card to tell
  for (const program of [...gl.info.programs ?? []]) {
    if (others.has(program)) continue
    await rest()
    program.getUniforms()
  }
  await rest()

  const all = [...meshes, halo as Mesh]
  const were = all.map(({ visible }) => visible)
  for (const thing of all) thing.visible = false
  let given = 0
  const seen = new Set<unknown>()
  for (const [i, thing] of all.entries()) {
    thing.visible = true
    thing.frustumCulled = false
    given += seen.has(thing.geometry) ? 0 : bytesOf(thing)
    seen.add(thing.geometry)
    if (given < BYTES_AT_ONCE && i < all.length - 1) continue
    drawn(() => drawAside(camera))
    for (const done of all.slice(0, i + 1)) done.visible = false
    given = 0
    await rest()
  }
  drawn(() => drawAside(camera, sky))
  await rest()
  all.forEach((thing, i) => {
    thing.visible = were[i]
    thing.frustumCulled = true
  })
  if (!drawShadows) return
  // shadows have shaders of their own, which are made as they are drawn: so the first few times with one kind of thing alone
  const kinds = new Map(meshes.filter(({ castShadow }) => castShadow).map((mesh) => {
    const { side, uuid, alphaTest } = mesh.material as Material
    return [`${mesh instanceof InstancedMesh} ${side} ${alphaTest > 0 && uuid}`, mesh]
  }))
  const shown = meshes.filter(({ visible }) => visible)
  for (const mesh of kinds.values()) {
    for (const other of shown) other.visible = other === mesh
    drawShadows()
    await rest()
  }
  for (const mesh of shown) mesh.visible = true
  drawShadows()
}
