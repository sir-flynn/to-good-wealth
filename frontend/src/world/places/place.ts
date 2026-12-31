import { type Mesh, type Object3D, type Camera, PerspectiveCamera, Scene, type WebGLRenderer } from 'three'
import { LikeScreen } from '../../scene/stage/likeScreen'
import { breathe as nextPicture } from '../maps/breathe'
import type { MapEntry } from '../maps/catalogue'
import { pictureBytes } from '../maps/memory'
import type { Site } from '../maps/site'
import type { LoadedMap } from '../maps/upload'
import type { About, Hand } from './about'
import { assemble } from './assemble'
import type { PlaceDetail } from './detail'
import { about as gleneagles } from './gleneagles/about'
import { asThePlaceDraws, withShadows } from './gl'
import { createFinishes } from './kit/finishes'
import type { NearMap, Nearest } from './kit/finishes/earth'
import type { Ground } from './kit/land/survey'
import type { View } from './kit/view'
import { createHalo } from './light/halo'
import { lightPlace } from './light/light'
import type { Mood } from './light/moods'
import { createHanger, leafTexture, type Painting } from './load/pictures'
import { piecesOf } from './load/maker'

/** Metres in one unit of a place's scene. Its cameras are set in units; everything else here is in metres. */
export const METRES = 10
/** How long the woods take to thin when a move begins, and to fill again when it ends. */
const WOODS_S = 0.7
/** Pieces of geometry are handed to the card until this much has gone, and then the page draws a picture. */
const BYTES_AT_ONCE = 1_000_000

/** The places that have been built, by the id of their site. */
const places: Record<string, About> = { 'the-gleneagles-hotel': gleneagles }
export const builtPlaces = Object.keys(places)

export interface Wanted {
  id: string
  site: Site
  /** The maps the place lies in, the widest first, as the store gives them. The last three are used. */
  entries: MapEntry[]
  maps: LoadedMap[]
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
  /** A clock that never stops, for water and the flag. Hold it still for somebody who wants less movement. */
  seconds: number
  moving: boolean
}

export interface Place {
  /** One unit is METRES metres: x to the east, z to the south, y up from the ground floor. */
  readonly scene: Scene
  /** Its sky alone, for a camera at its middle, to go behind the planet while the camera is still high. */
  readonly sky: Scene
  readonly exposure: number
  readonly door: View
  readonly views: Record<string, View>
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
  /** On the graphics card, its shadows and paintings with it but not the maps. */
  readonly bytes: { shapes: number; pictures: number; shadows: number }
  dispose(): void
}

const nearest = (entries: MapEntry[], maps: LoadedMap[]): Nearest => {
  const three = entries.slice(-3).map(({ half, steep }, i): NearMap => ({ look: maps.slice(-3)[i].look, lie: maps.slice(-3)[i].lie, half, steep }))
  if (three.length < 3 || maps.length !== entries.length) throw new Error('The place lies in too few maps')
  return [three[0], three[1], three[2]]
}

/**
 * Makes a place ready to be drawn without holding the page up: built and painted in a worker, handed over a little at a time, its shaders
 * prepared and its shadows drawn. Rejects if anything fails or it is no longer wanted, and then leaves nothing behind.
 */
export async function createPlace(gl: WebGLRenderer, { id, site, entries, maps, detail, mood = 'dusk', signal, breathe = nextPicture }: Wanted): Promise<Place> {
  const about = places[id]
  if (!about) throw new Error(`Nobody has built "${id}"`)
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
    const near = nearest(entries, maps)
    const hanger = createHanger(gl, breathe)
    let model, leaves: ReturnType<typeof leafTexture> | undefined
    const paintings: Partial<Record<'near' | 'far', Painting>> = {}
    try {
      await hanger.prepare()
      for await (const piece of piecesOf(id, site, detail, signal)) {
        await rest()
        if (piece.kind === 'model') model = piece.model
        else if (piece.kind === 'leaves') leaves = keep(leafTexture(piece.sheet))
        else {
          const painting = await hanger.hang(piece)
          if (painting) paintings[piece.kind] = keep(painting)
        }
      }
    } finally {
      hanger.dispose()
    }
    if (!model || !leaves || !paintings.near || !paintings.far) throw new Error('The place is not whole')
    await rest()

    const finishes = keep(createFinishes(leaves, near, { near: paintings.near.picture, far: paintings.far.picture, nearSquare: about.near, farSquare: about.far, middle: about.paintingMiddle }))
    const assembled = keep(assemble(model, finishes, about.turn))
    const halo = keep(createHalo())
    const scene = new Scene()
    scene.name = id
    assembled.group.scale.setScalar(1 / METRES)
    assembled.group.add(halo.halo)
    scene.add(assembled.group)
    await rest()
    const lights = keep(lightPlace(gl, scene, METRES, about, detail.shadows))
    let light = lights.light(mood)
    finishes.light(light)
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false // nothing here ever moves but in its shader

    const drawn = <T>(work: () => T) => asThePlaceDraws(gl, light.exposure, Boolean(detail.shadows), work)
    const aside = keep(new LikeScreen(1, 1))
    /** Draws where nobody sees it, so that the card has everything to hand. */
    const drawAside = (camera: Camera, what = scene) => {
      const before = gl.getRenderTarget()
      gl.setRenderTarget(aside.target)
      try {
        gl.render(what, camera)
      } finally {
        gl.setRenderTarget(before)
      }
    }
    const drawShadows = () => {
      if (!detail.shadows) return
      const board = gl.shadowMap.type
      const away = new PerspectiveCamera(1, 1, 0.1, 0.2) // the shadows are all that is wanted, so it looks at nothing
      away.position.y = 1e6
      away.updateMatrixWorld()
      assembled.thin(0, 1, detail)
      drawn(() => withShadows(gl, board, () => drawAside(away)))
    }
    await warm({ gl, scene, sky: lights.sky, meshes: assembled.meshes, halo: halo.halo, drawn, drawAside, rest })
    drawShadows()
    await rest()
    // from the air once, for the plainer shapes
    const above = new PerspectiveCamera(50, 1, 1, 2600)
    above.position.y = 200
    above.lookAt(0, 0, 0)
    above.updateMatrixWorld()
    assembled.thin(2000, 0, detail)
    drawn(() => drawAside(above))
    await rest()

    const pictures = pictureBytes(leaves.image.width, leaves.image.height, 'rgba') + paintings.near.bytes + paintings.far.bytes
    let calm = 1
    let before: number | null = null
    let ground: Ground | null = null
    return {
      scene, sky: lights.sky, door: about.door, views: about.views, hand: about.hand, halo: halo.halo, triangles: assembled.triangles,
      bytes: { shapes: assembled.bytes, pictures, shadows: detail.shadows ? pictureBytes(detail.shadows, detail.shadows, 'rgba', false) * 2 : 0 },
      get exposure() { return light.exposure },
      groundAt: (x, z) => (ground ??= about.groundOf(site))(x, z),
      clip: (left) => [Math.max(0.1, Math.min(12, left * 0.002)), 2600],
      show({ left, height, seconds, moving }) {
        const since = before === null ? 0 : Math.max(0, seconds - before)
        before = seconds
        calm = Math.min(1, Math.max(0, calm + (moving ? -1 : 1) * since / WOODS_S))
        assembled.thin(left, calm, detail)
        halo.show(left, light.lit === 1)
        lights.haze(height)
        finishes.time(seconds)
      },
      draw(camera) { drawn(() => gl.render(scene, camera)) },
      drawSky(camera) { drawn(() => gl.render(lights.sky, camera)) },
      light(next) {
        light = lights.light(next)
        finishes.light(light)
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
  rest(): Promise<void>
}

const bytesOf = ({ geometry }: Mesh) => Object.values(geometry.attributes).reduce((sum, { array }) => sum + array.byteLength, 0)

/** Prepares every shader, and then hands every shape to the card, a few at a time. */
async function warm({ gl, scene, sky, meshes, halo, drawn, drawAside, rest }: Warming) {
  const camera = new PerspectiveCamera(50, 1, 0.1, 2600)
  const waits: Promise<unknown>[] = []
  const known = new Set<unknown>()
  for (const thing of [...meshes, halo as Mesh, ...sky.children as Mesh[]]) {
    if (known.has(thing.material)) continue
    known.add(thing.material)
    waits.push(drawn(() => gl.compileAsync(thing, camera, scene)))
    await rest()
  }
  await Promise.all(waits)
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
  all.forEach((thing, i) => {
    thing.visible = were[i]
    thing.frustumCulled = true
  })
}
