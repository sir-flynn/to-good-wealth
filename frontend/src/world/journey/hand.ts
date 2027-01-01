import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Hand } from '../places/about'
import type { Ground } from '../places/kit/land/survey'
import type { View } from '../places/kit/view'
import type { Sight } from './path'

const { clamp, lerp } = MathUtils
const RAD = Math.PI / 180
const QUICK = 11
const CALM = 0.002
/** Degrees for each pixel a finger moves, for each press of an arrow, and what one notch of a wheel does. */
const TURN = [0.28, 0.22] as const
const ARROWS: Record<string, readonly [round: number, up: number]> = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }
const KEYS: Record<string, number> = { '+': 0.85, '=': 0.85, '-': 1.18, _: 1.18 }
const WHEEL = 0.0016
const LINE_PX = 30
/** A picture narrower than this is seen from further back, and through a wider lens. */
const USUAL_ASPECT = 1.3
const WIDEST = 68
/** Metres kept over the ground on the way there and home. */
const OVER_GROUND = 5
/** Spots on the way to what is looked at where roofs are looked for. */
const ALONG = 32

interface Pose { at: Vector3; round: number; up: number; away: number }
const turnTo = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180

function poseOf({ eye, at }: Pick<View, 'eye' | 'at'>): Pose {
  const from = eye.clone().sub(at)
  const away = from.length()
  return { at: at.clone(), round: Math.atan2(from.x, from.z) / RAD, up: Math.asin(from.y / away) / RAD, away }
}

/** A camera that is turned by hand about a place, and stays where there is something to see. Everything is in metres. */
export class Looker {
  private readonly now: Pose
  private readonly goal: Pose
  private fov: number
  private readonly camera = new PerspectiveCamera()
  aspect = 1

  constructor(view: View, private readonly hand: Hand, private readonly ground: Ground) {
    this.now = poseOf(view)
    this.goal = poseOf(view)
    this.fov = view.fov
  }

  /** Begins again from another view. */
  face(view: View) {
    Object.assign(this.now, poseOf(view))
    Object.assign(this.goal, poseOf(view))
    this.fov = view.fov
  }

  turn(round: number, up: number) {
    const { goal, hand } = this
    const [from, to] = hand.round
    goal.round = clamp(turnTo((from + to) / 2, goal.round + round), from, to)
    goal.up = clamp(goal.up + up, ...hand.up)
  }

  /** Comes nearer for less than 1. */
  zoom(factor: number) { this.goal.away = clamp(this.goal.away * factor, ...this.hand.away) }

  /** Moves what is looked at with the fingers, given how far they moved as shares of the picture's height. */
  slide(dx: number, dy: number) {
    const { goal, hand: { within: [low, high] } } = this
    const a = goal.round * RAD
    const k = goal.away * Math.tan((this.fov * RAD) / 2) * 2
    const deep = dy / Math.max(0.35, Math.sin(Math.abs(goal.up) * RAD))
    goal.at.x = clamp(goal.at.x - (Math.cos(a) * dx + Math.sin(a) * deep) * k, low[0], high[0])
    goal.at.z = clamp(goal.at.z - (Math.cos(a) * deep - Math.sin(a) * dx) * k, low[2], high[2])
  }

  /** Follows the hand. Returns whether it is still moving. */
  step(delta: number): boolean {
    const { now, goal } = this
    const k = 1 - Math.exp(-delta * QUICK)
    const left = now.at.distanceTo(goal.at) / now.away + (Math.abs(goal.round - now.round) + Math.abs(goal.up - now.up)) / 57 + Math.abs(goal.away - now.away) / now.away
    now.at.lerp(goal.at, k)
    for (const what of ['round', 'up', 'away'] as const) now[what] = lerp(now[what], goal[what], k)
    return left > CALM
  }

  /** How high a camera on its way is kept over a spot: clear of a roof, and of the ground where there is none. */
  clearAt = (x: number, z: number): number => this.hand.over?.roofAt(x, z) ?? this.ground(x, z) + OVER_GROUND

  /** How high a camera has to stand there to see what it looks at over the roofs between them. */
  private overRoofs(at: Vector3, { x, y, z }: Vector3): number {
    const { over } = this.hand
    if (!over) return y
    const far = Math.hypot(x - at.x, z - at.z)
    let high = y
    for (let k = 1; k <= ALONG; k++) {
      const t = k / ALONG
      if (far * t < over.beyond) continue
      const roof = over.roofAt(lerp(at.x, x, t), lerp(at.z, z, t))
      if (roof !== null) high = Math.max(high, at.y + (roof - at.y) / t)
    }
    return high
  }

  sight(): Sight & { at: Vector3 } {
    const { now: { at, round, up, away }, camera } = this
    const narrow = Math.max(1, USUAL_ASPECT / this.aspect)
    const reach = Math.min(away * narrow ** 0.12, this.hand.most?.(round) ?? Infinity)
    camera.position.set(Math.sin(round * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), Math.cos(round * RAD) * Math.cos(up * RAD)).multiplyScalar(reach).add(at)
    camera.position.y = Math.max(camera.position.y, this.ground(camera.position.x, camera.position.z) + this.hand.above)
    camera.position.y = this.overRoofs(at, camera.position)
    camera.lookAt(at)
    return { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: Math.min(WIDEST, this.fov * narrow ** 0.62), shift: [0, 0], at: at.clone() }
  }
}

/** Has drags, pinches, the wheel and the arrow keys turn it, for as long as `free` says so. Returns how to stop. */
export function turnedBy(element: HTMLElement, looker: Looker, free: () => boolean): () => void {
  const stop = new AbortController()
  const { signal } = stop
  const down = new Map<number, { x: number; y: number; slides: boolean }>()
  let gap = 0
  let middle = { x: 0, y: 0 }
  const spread = () => {
    const [a, b] = [...down.values()]
    return { gap: Math.hypot(a.x - b.x, a.y - b.y), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  }
  const measure = () => { if (down.size === 2) ({ gap, middle } = spread()) }

  element.addEventListener('pointerdown', event => {
    if (!free()) return
    down.set(event.pointerId, { x: event.clientX, y: event.clientY, slides: event.button === 2 || event.shiftKey })
    measure()
  }, { signal })
  addEventListener('pointermove', event => {
    const was = down.get(event.pointerId)
    if (!was) return
    const [dx, dy] = [event.clientX - was.x, event.clientY - was.y]
    Object.assign(was, { x: event.clientX, y: event.clientY })
    if (!free()) return
    const { clientHeight: tall } = element
    if (down.size === 1 && was.slides) looker.slide(dx / tall, dy / tall)
    else if (down.size === 1) looker.turn(-dx * TURN[0], dy * TURN[1])
    else if (down.size === 2) {
      const next = spread()
      looker.zoom(gap / Math.max(1, next.gap))
      looker.slide((next.middle.x - middle.x) / tall, (next.middle.y - middle.y) / tall)
      ;({ gap, middle } = next)
    }
  }, { signal })
  for (const name of ['pointerup', 'pointercancel'] as const) {
    addEventListener(name, event => {
      down.delete(event.pointerId)
      measure()
    }, { signal })
  }
  element.addEventListener('contextmenu', event => { if (free()) event.preventDefault() }, { signal })
  element.addEventListener('wheel', event => {
    if (!free()) return
    event.preventDefault()
    looker.zoom(Math.exp(clamp(event.deltaY * (event.deltaMode ? LINE_PX : 1), -240, 240) * WHEEL))
  }, { signal, passive: false })
  addEventListener('keydown', event => {
    if (!free() || event.ctrlKey || event.metaKey || event.altKey) return
    const arrow = ARROWS[event.key]
    const factor = KEYS[event.key]
    if (arrow) {
      event.preventDefault()
      looker.turn(...arrow)
    } else if (factor) looker.zoom(factor)
  }, { signal })
  return () => stop.abort()
}
