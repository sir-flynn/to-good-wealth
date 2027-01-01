import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { loan } from '../camera/loan'
import type { Block, Grounds } from './beacon/grounds'
import { leanTowards, onTheWay, type Pose, poseOf, type Room, type Sight, sightOf, WAY } from './flight'
import type { Trip } from './visits'

interface Controls { target: Vector3 }
type Stage = 'there' | 'staying' | 'pausing' | 'home'

interface Away {
  trip: Trip
  stage: Stage
  /** Seconds into this stage, and how long it takes. */
  at: number
  lasts: number
  /** Where the board's camera was, and is again at the end. */
  home: Pose
  from: Pose
  /** Null while it only leans over from the seat. */
  sight: Sight | null
  /** The block it looks at, as high as the camera takes it to be. */
  block: Block | null
  round: number
  above: number
  closer: number
  /** On the quick way home already. */
  hurried: boolean
}

/** The first visit stops part of the way home, for this long, to say that one can come back. */
const [HALF_WAY, PAUSE] = [0.42, 2.6]
/** How quickly the camera makes room for something higher than what was there. */
const RISES = 4
/** A place for the board's camera this far from the one it was on its way to is another. */
const ELSEWHERE = 1
const [NEAREST, FURTHEST] = [0.45, 2.2]
const [LOWEST, HIGHEST] = [-0.35, 0.8]

/** Moves the board's camera to a town and back. It borrows it for the whole way, and always gives it back as it was. */
export class CameraCoach {
  private away: Away | null = null
  /** The angle something was last seen from. */
  private last: number | null = null
  private paused = false
  room: Room = { width: 1, height: 1, insets: { top: 0, right: 0, bottom: 0, left: 0 } }

  constructor(private readonly camera: PerspectiveCamera, private readonly controls: () => Controls | null, private readonly grounds: Grounds) {}

  get stage(): Stage | null { return this.away?.stage ?? null }
  /** Whether the camera is not where the board's own would be. */
  get isOut() { return this.away !== null }
  /** Staying does not count: it would have a picture that hardly changes drawn at full pace for as long as somebody cares to look. */
  get isMoving() { return this.away !== null && this.away.stage !== 'staying' }

  /** How long it has been on its way to this player's town, or there. */
  hasBeenWith(playerId: string) {
    const { away } = this
    if (!away || away.trip.playerId !== playerId || away.stage === 'home' || away.stage === 'pausing') return 0
    return away.stage === 'staying' ? away.lasts + away.at : away.at
  }

  /** False if there is nothing to see there, or the camera is lent to somebody else. */
  go(trip: Trip, jump: boolean): boolean {
    if (!this.away && loan.lent) return false
    const island = this.grounds.island(trip.playerId)
    const controls = this.controls()
    if (!island || !controls) return false
    const { position, view } = this.camera
    const now: Pose = this.away ? this.pose() : {
      position: position.clone(), target: controls.target.clone(),
      shiftX: view ? (-view.offsetX * 2) / view.fullWidth : 0, shiftY: view ? (view.offsetY * 2) / view.fullHeight : 0,
    }
    const block = trip.block === null ? null : this.grounds.block(trip.playerId, trip.block)
    const sight = trip.manner === 'glide' ? null : sightOf(island, block, this.last, this.room, this.grounds.over?.(trip.playerId))
    if (sight?.angle != null) this.last = sight.angle
    this.away = { trip, stage: 'there', at: 0, lasts: jump ? 0 : WAY.there, home: this.away?.home ?? now, from: now, sight, block, round: 0, above: 0, closer: 1, hurried: false }
    loan.lent = true
    return true
  }

  /** `hurry` is when something waits for them, whatever stage they are at. Otherwise the first time stops on the way, to say that they may come back. */
  goHome({ hurry, jump, pauses }: { hurry: boolean; jump: boolean; pauses: boolean }) {
    const { away } = this
    if (!away || away.hurried || (!hurry && (away.stage === 'home' || away.stage === 'pausing'))) return
    away.hurried = hurry
    if (away.stage === 'home' && away.lasts - away.at <= WAY.called) return // there as soon as it could be
    const pause = pauses && !hurry && !jump && !this.paused
    if (pause) this.paused = true
    const from = this.pose() // before its way home is another, by which a glide stands
    away.home = loan.seat?.() ?? away.home // straight to what is wanted now, and not first to where it was
    Object.assign(away, { stage: pause ? 'pausing' : 'home', from, at: 0, lasts: jump ? 0 : hurry ? WAY.called : WAY.home })
  }

  /** Something else was asked for on the way home, so the way leads there from here. What only makes a little more room is seen to at the board. */
  private turnAside(away: Away) {
    const seat = away.stage === 'home' || away.stage === 'pausing' ? loan.seat?.() : null
    if (!seat || seat.position.distanceTo(away.home.position) < ELSEWHERE) return
    const from = this.pose()
    Object.assign(away, { stage: 'home', from, home: seat, at: 0, lasts: away.lasts && WAY.home })
  }

  /** A hand on the picture: radians round and up, and how much nearer. */
  turn(round: number, above: number, closer = 1) {
    const { away } = this
    if (!away?.sight || away.stage === 'home') return
    away.round += round
    away.above = MathUtils.clamp(away.above + above, LOWEST, HIGHEST)
    away.closer = MathUtils.clamp(away.closer * closer, NEAREST, FURTHEST)
  }

  /** Before each picture, after the board's own camera. */
  step(delta: number, still: boolean) {
    const { away, camera } = this
    if (!away) return
    this.turnAside(away)
    away.at += delta
    this.lookUp(away, still ? 1 : 1 - Math.exp(-RISES * delta))
    if (away.stage === 'there' && away.at >= away.lasts) Object.assign(away, { stage: 'staying', at: away.at - away.lasts })
    if (away.stage === 'staying' && !still && away.trip.why !== 'asked') away.round += (away.sight?.drift ?? 0) * delta
    if (away.stage === 'pausing' && away.at >= WAY.home + PAUSE) Object.assign(away, { stage: 'home', from: this.pose(), at: 0, lasts: WAY.home })
    const { position, target, shiftX, shiftY } = this.pose()
    camera.position.copy(position)
    camera.lookAt(target)
    this.shift(shiftX, shiftY)
    if (away.stage === 'home' && away.at >= away.lasts) this.giveBack()
  }

  /** Something tall may be on its way to where there were only trees, so the picture makes room for it once the town has been drawn with it. */
  private lookUp({ block, trip }: Away, share: number) {
    const high = block && this.grounds.block(trip.playerId, trip.block!)?.high
    if (block && high) block.high = MathUtils.lerp(block.high, high, share)
  }

  /** The camera is the board's again, at once. */
  giveBack() {
    const { away, camera } = this
    if (!away) return
    this.away = null
    camera.position.copy(away.home.position)
    camera.lookAt(away.home.target)
    this.controls()?.target.copy(away.home.target)
    this.shift(away.home.shiftX, away.home.shiftY)
    loan.lent = false
  }

  private shift(x: number, y: number) {
    const { width, height } = this.room
    this.camera.setViewOffset(width, height, (-x * width) / 2, (y * height) / 2, width, height)
  }

  private pose(): Pose {
    const { stage, at, lasts, home, from } = this.away!
    const share = lasts ? at / lasts : 1
    if (stage === 'home') return onTheWay(from, home, share)
    if (stage === 'pausing') return { ...from, position: onTheWay(from, home, Math.min(1, at / WAY.home) * HALF_WAY).position } // looking back at the town
    return stage === 'there' ? onTheWay(from, this.there(), share) : this.there()
  }

  private there(): Pose {
    const { trip, sight, home, round, above, closer } = this.away!
    if (sight) return poseOf(sight, this.room, { round, above, closer })
    const island = this.grounds.island(trip.playerId)
    return island ? leanTowards(home, island, this.room) : home
  }
}
