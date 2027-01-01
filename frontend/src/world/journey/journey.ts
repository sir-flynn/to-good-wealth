import { type PerspectiveCamera, Quaternion, type Vector3, type WebGLRenderer } from 'three'
import type { GlobeParts } from '../../scene/globe/boardGlobe'
import type { Act } from '../../scene/stage/stage'
import { type Shown, Showing } from '../../scene/stage/Showing'
import { whenForgotten } from '../../settings/fewerDots'
import { type Spot, toPlace } from '../planet/axes'
import { setLens } from '../planet/planet'
import type { View } from '../places/kit/view'
import { Looker, turnedBy } from './hand'
import { type BoardLook, boardAt, type Outing } from './outing'
import { Leaving, wayHome } from './leaving'
import { type Looking, type Path, plotInPieces, shown, type Sight, sightOf } from './path'
import { atOnce, type Pieces } from './pieces'
import { Schedule, type Stage, WAY_S } from './schedule'
import { keepStill } from './still'

/** How long the picture takes to change into another when somebody is in a hurry. */
const BLEND_S = 0.4
/** A picture that took far longer than it should does not make the journey jump. */
const LONGEST_STEP_S = 0.1
/** The picture at the place is drawn finely again once the hand has been still for this long. */
const SETTLES_S = 0.2
/** The sea can be seen from further off than this, in the board's units, and has to go on taking its reflection. */
const SEA_IN_SIGHT = 1.6
const EVERY = 3
/**
 * Windows takes back the memory of a graphics card from whatever has not been drawn for some seconds, and half a second goes by when it is
 * drawn again. So the board is drawn this often behind a picture that covers it, while nobody moves the camera.
 */
const KEEP_WARM_S = 1.5
const WARM_AT_LEAST_S = 5
/** Where nothing is to move, the last picture stays once the hand has been still for this long and every tree has come back. */
const RESTS_S = 1.5

/** What a journey may do with the board. The page gives it, and takes it back at the end. */
export interface BoardSide {
  /** The camera the board is drawn with. It is only moved during the flight, and is left where it was. */
  camera: PerspectiveCamera
  globe: GlobeParts
  /** The middle of its ball, in the space of the board. */
  centre: Vector3
  radius: number
  look(): BoardLook
  /** How far the sky is towards dusk, for this player alone, and how much of the pins shows. */
  evening(share: number): void
  pins(share: number): void
  /** Whether this player has asked for less movement: then water, horses and flags stand still as well. */
  still(): boolean
  /** Whether the sea takes a new reflection in the next picture, and whether the shadows are drawn anew. */
  refresh(reflection: boolean, shadows: boolean): void
}

interface Needs {
  board: BoardSide
  spot: Pick<Spot, 'lat' | 'lng' | 'turn'>
  canvas: HTMLCanvasElement
  /** Called when it begins another part of the way. */
  onStage(stage: Stage): void
}

/** One trip from the board to a place and home. `step` it before everything else in a picture, and have it draw as an act on the stage. */
export class Journey implements Act {
  private readonly schedule: Schedule
  private readonly toPlace: Quaternion
  private readonly turnFrom: Quaternion
  private readonly turnTo: Quaternion
  private readonly seat: Sight
  private readonly clip: readonly [near: number, far: number]
  private readonly showing = new Showing()
  private outing: Outing | null = null
  private path: Path | null = null
  private looker: Looker | null = null
  private door: View | null = null
  private letGo: (() => void) | null = null
  /** Somebody who is about to go home, and turns away from what stands behind them. */
  private turning: Leaving | null = null
  private look: Looking | null = null
  private told: Stage | null = null
  /** Somebody is in a hurry: the next picture is the last of the way, and is kept to fade into where it goes. */
  private hurried = false
  private blend: { still: Shown & { dispose(): void }; left: number } | null = null
  private boardPictures = 0
  private seconds = 0
  /** What water, horses, flags and a crowd go by. It is not wound for somebody who wants less movement. */
  private clock = 0
  /** Seconds for which nothing at all has changed in the picture of the place. */
  private unchanged = 0
  private restless = 0
  private lost = false
  private sinceBoard = 0

  constructor(private readonly gl: WebGLRenderer, private readonly needs: Needs) {
    const { board, spot } = needs
    this.toPlace = new Quaternion().setFromRotationMatrix(toPlace({ ...spot, height: 0 }))
    this.seat = sightOf(board.camera)
    this.clip = [board.camera.near, board.camera.far]
    this.turnFrom = board.globe.turning.quaternion.clone()
    this.turnTo = shown(board.camera.position, board.centre).multiply(this.toPlace)
    this.schedule = new Schedule(this.turnFrom.angleTo(this.turnTo) / Math.PI)
  }

  get stage(): Stage { return this.turning ? 'home' : this.schedule.stage }
  /** The board has the picture to itself again. */
  get done() { return this.lost || (this.schedule.stage === 'over' && !this.blend) }
  /** Something other than water and flags is moving. */
  get moving() { return this.turning ? true : this.schedule.stage === 'there' ? this.restless > 0 || this.blend !== null : !this.schedule.waiting }
  get share() { return this.schedule.share }
  private get aspect() { return this.gl.domElement.width / this.gl.domElement.height }

  /** The place has been made ready, and the camera may leave the board. */
  welcome(outing: Outing) {
    this.outing = outing
    const { place } = outing
    this.door = place.viewOf('door', this.aspect)
    const looker = new Looker(this.door, place.hand, place.groundAt)
    this.looker = looker
    const letGo = [turnedBy(this.needs.canvas, looker, () => this.stage === 'there'), whenForgotten(() => { this.unchanged = 0 })] // or a picture that rests would stay as soft as it is
    this.letGo = () => { for (const each of letGo) each() }
    this.resize()
  }

  /** The canvas has changed its size, so the way has to be found again. */
  resize() {
    if (!this.outing || !this.looker) return
    const { width, height, clientWidth, clientHeight } = this.gl.domElement
    this.outing.setSize(width, height, clientWidth * clientHeight)
    this.looker.aspect = this.aspect
    this.unchanged = 0
    const door = this.outing.place.viewOf('door', this.aspect)
    if (door !== this.door) this.looker.face(this.door = door) // the phone was turned, and the place has another spot for that
    this.path = atOnce(this.wayFrom(this.looker.sight()))
    this.turning?.again(this.wayHome())
  }

  private wayHome() { return wayHome(this.looker!, sight => this.wayFrom(sight)) }

  private wayFrom(sight: ReturnType<Looker['sight']>): Pieces<Path> {
    const { board } = this.needs
    return plotInPieces({ centre: board.centre, radius: board.radius, site: this.turnTo.clone().multiply(this.toPlace.clone().invert()) }, this.seat, sight, this.aspect, this.looker!.clearAt)
  }

  step(delta: number) {
    const { schedule, needs: { board } } = this
    const before = this.stage
    const step = Math.min(delta, LONGEST_STEP_S)
    this.seconds += step
    if (!board.still()) this.clock += step
    if (!this.hurried) schedule.step(step, this.outing !== null && this.path !== null)
    if (this.blend && (this.blend.left -= step) <= 0) this.endBlend()
    board.evening(schedule.evening)
    board.pins(this.stage === 'there' ? 1 : schedule.pins) // nobody sees them there, and they are kept warm with the rest
    if (this.stage === 'there') this.lookRound(step)
    if (this.turning?.step(step)) this.setOff()
    if (before === 'turning' || !this.path) board.globe.turning.quaternion.slerpQuaternions(this.turnFrom, this.turnTo, schedule.turned)
    this.look = this.path && schedule.share > 0 && schedule.stage !== 'there' ? this.path.at(schedule.share) : null
    if (schedule.stage === 'there') this.look = this.lookingFromHere()
    this.unchanged = this.stage === 'there' && board.still() && !this.moving ? this.unchanged + step : 0
    this.standOverBoard()
    if (this.stage !== this.told) this.needs.onStage((this.told = this.stage))
  }

  private lookRound(step: number) {
    this.restless = this.looker!.step(step) ? SETTLES_S : Math.max(0, this.restless - step)
  }

  private lookingFromHere(): Looking {
    const { position, quaternion, fov, shift, at } = this.turning?.sight() ?? this.looker!.sight()
    const eye = position.sub(at)
    const still = this.path!.at(1)
    return { ...still, at, eye, turn: quaternion, left: eye.length(), lens: { fov, shift, aspect: this.aspect } }
  }

  /** Lends the journey's own camera to the board, for as long as the board can be seen, and turns its globe. */
  private standOverBoard() {
    const { look, needs: { board: { camera, globe, centre, refresh } } } = this
    const over = !look || boardAt(look.left).shown
    if (!over) {
      this.boardPictures = 0
      return refresh(false, false)
    }
    const picture = this.boardPictures++
    if (!look) {
      this.seatAgain()
      return refresh(true, true)
    }
    const { world, lens, site, stand } = look
    camera.position.copy(world.eye)
    camera.quaternion.copy(world.turn)
    setLens(camera, lens, Math.max(0.01, Math.min(0.2, world.left * 0.06)), this.clip[1])
    camera.updateMatrixWorld()
    globe.turning.quaternion.copy(site).multiply(this.toPlace)
    globe.stand.rotation.y = stand
    globe.fit(camera.position.distanceTo(centre))
    // the first picture takes a new one, or it would show what the sea reflected somewhere else
    refresh(picture === 0 || (world.left > SEA_IN_SIGHT && picture % EVERY === 0), picture % EVERY === 1 || picture === 0)
  }

  /** Puts the board's camera back where it was found. */
  private seatAgain() {
    const { camera } = this.needs.board
    camera.position.copy(this.seat.position)
    camera.quaternion.copy(this.seat.quaternion)
    setLens(camera, { fov: this.seat.fov, shift: this.seat.shift, aspect: this.aspect }, ...this.clip)
    camera.updateMatrixWorld()
  }

  draw(gl: WebGLRenderer, delta: number, drawBoard: (delta: number) => void) {
    const { look, outing, needs: { board: { globe, look: boardLook } } } = this
    const warmed = this.stage === 'there' && this.keepWarm(delta, drawBoard)
    if (this.unchanged > RESTS_S && !warmed) return // the canvas keeps what it shows
    if (look && outing) {
      outing.draw({
        look, seconds: this.seconds, clock: this.clock, moving: this.moving, board: boardLook(),
        drawBoard: ball => {
          globe.ball.visible = ball
          drawBoard(delta)
        },
      })
    } else {
      globe.ball.visible = true
      drawBoard(delta)
    }
    if (this.hurried) {
      this.hurried = false
      if (this.turning) this.schedule.goHome() // the way itself is not needed any more
      this.turning = null
      this.endBlend()
      this.blend = { still: keepStill(gl), left: BLEND_S }
      this.schedule.arrive()
    } else if (this.blend) this.showing.lay(gl, this.blend.still, Math.min(1, this.blend.left / BLEND_S))
  }

  /** Returns whether the board now lies on the canvas, so that the place has to go over it. */
  private keepWarm(delta: number, drawBoard: (delta: number) => void): boolean {
    this.sinceBoard += delta
    if (this.sinceBoard < (this.moving ? WARM_AT_LEAST_S : KEEP_WARM_S)) return false
    this.sinceBoard = 0
    const { camera, centre, globe } = this.needs.board
    this.seatAgain()
    globe.fit(camera.position.distanceTo(centre))
    globe.ball.visible = true
    drawBoard(0)
    return true
  }

  /** Is where it is going at once, by a short change of picture. */
  arrive() {
    if (this.turning || this.schedule.flying) this.hurried = true
  }

  private endBlend() {
    this.blend?.still.dispose()
    this.blend = null
  }

  /** Home from wherever it is, in so many seconds for the whole way or, once on the way home, for the rest of it. */
  goHome(seconds = WAY_S) {
    if (this.turning) return this.turning.hurry(seconds)
    if (this.stage === 'there') {
      this.turning = new Leaving(this.looker!, this.wayHome(), seconds) // from wherever the hand has taken it
      return
    }
    this.schedule.goHome(seconds)
  }

  /** The camera stands clear of what was behind it. */
  private setOff() {
    const { path, seconds } = this.turning!.end()
    this.turning = null
    this.path = path
    this.schedule.goHome(seconds)
  }

  /** The act could not be drawn, or the graphics card has given up. */
  dropped() { this.lost = true }

  /** Gives the board back as it was. The place is left for whoever made it to keep or let go of. */
  end() {
    const { board } = this.needs
    this.letGo?.()
    this.outing?.leave()
    this.endBlend()
    this.showing.dispose()
    this.seatAgain()
    board.globe.ball.visible = true
    board.evening(0)
    board.pins(1)
    board.refresh(true, true)
  }
}
