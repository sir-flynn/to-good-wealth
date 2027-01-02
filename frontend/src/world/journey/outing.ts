import { Color, PerspectiveCamera, Vector3, type WebGLRenderer } from 'three'
import { Load } from '../../scene/pace/Load'
import { LikeScreen } from '../../scene/stage/likeScreen'
import { Showing } from '../../scene/stage/Showing'
import { type FewerDots, sidesFor, whenForgotten } from '../../settings/fewerDots'
import { EARTH } from '../globe/enamel'
import type { MapEntry } from '../maps/catalogue'
import type { LoadedMap } from '../maps/upload'
import { createCutOut } from '../planet/cutOut'
import { lightPlanet, near } from '../planet/light'
import { createPlanet, setLens } from '../planet/planet'
import type { Weave } from '../planet/sheet'
import type { Spot } from '../planet/axes'
import { METRES, type Place } from '../places/place'
import type { Looking } from './path'

/**
 * Where one world passes into the next, in metres from the place. The planet is laid over the ball on the board while both are the same size
 * and the same way round, and the place lies under the planet before that thins out.
 */
export const JOIN = { planet: [1.75 * EARTH, 0.95 * EARTH], boardEnds: 0.36 * EARTH, place: [5200, 2300] } as const
/** Beyond the edge of the planet. The board fades into it before it goes, or a corner of it would turn dark between two pictures. */
const SPACE = new Color('#2a1a48')
const SPACE_FROM = 0.62 * EARTH
/** The sky of the place is wanted once the camera leans as low as this. */
const SKY_BELOW = 45

const AWAKE_MS = 1500

/** How finely the world is drawn. */
export interface Fineness {
  /** Dots in a picture while the camera travels, and at most when it is still. */
  moving: number
  resting: number
  /** How wide the planet is drawn while it lies over something else, beside the rest of the picture. */
  over: number
  weave: Weave
}

/** What the board's finishing passes add to a picture: how much contrast, and whether the colours of the finest level. */
export interface Finish { contrast: number; cinema: boolean }

/** What the board looks like just now, for the planet to match. */
export interface BoardLook { exposure: number; finish: Finish; /** From where its key light comes. */ keyFrom: Vector3 }

export interface Showings {
  look: Looking
  /** Runs on for as long as the page is open. */
  seconds: number
  /** The same for water and flags, which stand still while it does. */
  clock: number
  moving: boolean
  board: BoardLook
  /** Puts the board on the canvas, seen from its own camera, with the ball or without it. */
  drawBoard(ball: boolean): void
}

export type Outing = ReturnType<typeof createOuting>

interface Needs { spot: Spot; entries: MapEntry[]; maps: LoadedMap[]; place: Place; covers: Parameters<typeof createCutOut>[1]; metresInUnit: number; fineness: Fineness; /** What was found out of this place at this level when somebody was last there. */ dots: FewerDots }

/** Whether the board is in the picture so many metres from the place, and whether its ball has gone behind the planet. */
export const boardAt = (left: number) => ({ shown: left > JOIN.boardEnds, ball: left >= JOIN.planet[1] })

/** Draws every picture between the board and one place. It says nothing of when: that is the journey's part. */
export function createOuting(gl: WebGLRenderer, { spot, entries, maps, place, covers, metresInUnit, fineness, dots }: Needs) {
  const planet = createPlanet(spot, entries, maps, place.front, fineness.weave)
  const cuts = createCutOut(planet.scene, covers, metresInUnit)
  const picture = new LikeScreen(1, 1)
  const above = new LikeScreen(1, 1)
  const showing = new Showing()
  const camera = new PerspectiveCamera()
  const key = new Vector3()
  const clear = new Color()
  let ratio = 1
  let most = { width: 1, height: 1 }
  let drawnAt = 0
  const load = new Load(gl.getContext() as WebGL2RenderingContext)
  let rested = false

  /** How many times smaller each side is than the canvas while the camera travels. */
  const within = (width: number, height: number, dots: number) => Math.min(1, Math.sqrt(dots / (width * height)))

  function aimPlanet({ look, board }: Showings, overBoard: boolean) {
    const { left, at, eye, turn, lens, site } = look
    lightPlanet(planet.uniforms, left, Math.max(3, at.y + eye.y), place.evening, key.copy(board.keyFrom).applyQuaternion(site.clone().invert()).normalize())
    planet.uniforms.uMade.value = board.exposure
    planet.uniforms.uContrast.value = board.finish.contrast
    planet.uniforms.uCinema.value = board.finish.cinema ? 1 : 0
    planet.aim(at, eye, turn, left, lens)
    if (overBoard) cuts.fit(look)
    else cuts.hide()
  }

  /** The planet by itself, clear all round, or as far into the colour of space as is said. */
  function drawAbove(space = 0) {
    const alpha = gl.getClearAlpha()
    gl.getClearColor(clear)
    gl.setRenderTarget(above.target)
    gl.setClearColor(SPACE, space)
    gl.clear()
    planet.draw(gl)
    gl.setClearColor(clear, alpha)
  }

  function stand({ at, eye, turn, left, lens }: Looking) {
    camera.position.copy(at).add(eye).divideScalar(METRES)
    camera.quaternion.copy(turn)
    setLens(camera, lens, ...place.clip(left))
    camera.updateMatrixWorld()
  }

  function drawPlace({ look, seconds, clock, moving }: Showings) {
    stand(look)
    place.show({ left: look.left, height: Math.max(3, look.at.y + look.eye.y), seconds, clock, moving })
    gl.setRenderTarget(picture.target)
    place.draw(camera)
  }

  function drawPlanetAlone({ look }: Showings) {
    const alpha = gl.getClearAlpha()
    gl.getClearColor(clear)
    gl.setRenderTarget(picture.target)
    gl.setClearColor(SPACE, 1)
    gl.clear()
    gl.setClearColor(clear, alpha)
    if (look.elevation < SKY_BELOW) {
      camera.position.set(0, 0, 0)
      camera.quaternion.copy(look.turn)
      setLens(camera, look.lens, 1, 9000)
      camera.updateMatrixWorld()
      place.drawSky(camera)
      gl.setRenderTarget(picture.target)
    }
    gl.autoClear = false
    planet.draw(gl)
    gl.autoClear = true
  }

  /** Gives the picture its dots. One that were only drawn smaller would still cost the smoothing of all its edges. */
  function fit() {
    picture.setSize(Math.round(most.width * dots.side), Math.round(most.height * dots.side))
    ratio = within(picture.target.width, picture.target.height, fineness.moving)
  }

  /** Lets go of dots where a place at rest is too much for the card. On the way there are few enough. */
  function keepUp(atRest: boolean, now: number) {
    if (!atRest) load.stop()
    const slow = atRest && dots.room ? load.look(now, rested ? now - drawnAt : 0) : null
    if (slow !== null && dots.hear(slow, now)) fit()
    rested = atRest
  }

  /** The player has asked for every dot again. */
  const stopHearing = whenForgotten(() => {
    load.forget()
    fit()
  })

  /** Draws one picture onto the canvas, or where nobody sees it. */
  function draw(now: Showings, unseen = false) {
    const { left } = now.look
    const at = performance.now()
    keepUp(!now.moving && !unseen && left < JOIN.place[1], at)
    drawnAt = at
    const { shown, ball } = boardAt(left)
    const flying = now.moving
    const side = flying ? ratio : 1
    picture.use(picture.target.width * side, picture.target.height * side)
    above.use(above.target.width, above.target.height)
    const { autoClear } = gl
    gl.autoClear = true
    if (shown) {
      const laid = near(left, ...JOIN.planet)
      if (!unseen) now.drawBoard(ball)
      if (left < JOIN.planet[0]) {
        aimPlanet(now, true)
        drawAbove(near(left, SPACE_FROM, JOIN.boardEnds))
        if (!unseen) showing.lay(gl, above, laid)
      }
    } else if (left < JOIN.place[0]) {
      const still = 1 - near(left, ...JOIN.place)
      drawPlace(now)
      if (still > 0) {
        aimPlanet(now, false)
        drawAbove()
      }
      if (!unseen) showing.fill(gl, picture, above, still)
    } else {
      aimPlanet(now, false)
      drawPlanetAlone(now)
      if (!unseen) showing.fill(gl, picture)
    }
    gl.autoClear = autoClear
  }

  return {
    place, planet, draw, showing,
    /** Whether it was drawn so lately that the card still has it at hand. */
    awake: () => performance.now() - drawnAt < AWAKE_MS,
    /** Nobody is there any more. */
    leave: () => load.stop(),
    /** The dots of the canvas, and the `points` of the page that it covers, once somebody is there. The world is drawn with fewer where there are more than it may have. */
    setSize(width: number, height: number, points?: number) {
      const still = within(width, height, fineness.resting)
      const [w, h] = [Math.round(width * still), Math.round(height * still)]
      most = { width: w, height: h }
      if (points) dots.fit(sidesFor(Math.sqrt((w * h) / points)))
      fit()
      const moving = within(w, h, fineness.moving) * fineness.over
      above.setSize(Math.round(w * moving), Math.round(h * moving))
    },
    /** For the shaders, which have to be prepared before anything is drawn. */
    async prepare() {
      const before = gl.getRenderTarget()
      gl.setRenderTarget(picture.target)
      const compiled = [gl.compileAsync(planet.scene, planet.camera), showing.prepare(gl)]
      gl.setRenderTarget(before)
      await Promise.all(compiled)
    },
    dispose() {
      stopHearing()
      load.stop()
      cuts.dispose()
      planet.dispose()
      picture.dispose()
      above.dispose()
      showing.dispose()
      place.dispose()
    },
  }
}
