import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useMemo, useRef } from 'react'
import { MathUtils, type PerspectiveCamera, Spherical, TOUCH, Vector3 } from 'three'
import { useGame } from '../../net/store'
import { useSettings } from '../../settings/store'
import { isBeingGiven } from '../../ui/logic/craze'
import { useLayout } from '../../ui/useLayout'
import { LANDMARK, tileOf, type Vec3 } from '../layout'
import { live } from '../pieces/live'
import { turnTowards } from '../pieces/travel'
import { useBoard } from '../store'
import { director } from './director'
import { loan } from './loan'
import { Dolly } from './Dolly'
import { closeView, cramped, defaultView, frame, viewOf, wideView } from './framing'
import { insetsFor, insetsForBay, type Screen } from './insets'
import { cameraInsets } from './shot'

const PATIENCE_MS = 4000
const SWAY = 0.14
const NEAREST = 0.38
const FURTHEST = 1.5
const HOME = 0.05
const LANDMARK_AT: Vec3 = [LANDMARK.x, 0, LANDMARK.z]

const offset = new Vector3()
const aim = new Vector3()
const step = new Vector3()
const spherical = new Spherical()

/** Before a game and after it nothing is asked of anybody, so a window with the room shows the whole bay. */
const showsBay = (screen: Screen, width: number, height: number) => screen !== 'game' && width > height

/** Frames the board, the bay or a dream for the window, follows play gently, and stands aside as soon as the player takes hold. */
export function CameraRig({ screen }: { screen: Screen }) {
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const hand = useRef({ holding: false, taken: false, homing: true, releasedAt: -PATIENCE_MS })
  const shift = useRef({ x: 0, y: 0, placed: false })
  const layout = useLayout()
  const viewing = useBoard(s => s.viewing)
  const asked = useBoard(s => s.wide)
  const covered = useBoard(s => s.covered)
  const recentred = useBoard(s => s.recentred)
  const shot = useBoard(s => s.shot)
  const dolly = useRef<Dolly>(null)
  const turnId = useGame(s => s.state?.turnId)
  const active = useBoard(s => (screen === 'game' && turnId ? s.marked[turnId] : undefined))
  const giving = useGame(s => s.state !== null && isBeingGiven(s.state))
  const drifting = screen === 'welcome' || screen === 'lobby'
  const wide = asked || showsBay(screen, width, height)
  const { view, framing, close } = useMemo(() => {
    if (shot) return { view: shot.view, framing: frame(shot.view, width, height, cameraInsets(shot)), close: false }
    const clear = insetsFor(screen, layout, width, height, viewing !== null, covered)
    const insets = wide && !viewing ? insetsForBay(clear, screen, layout) : clear
    const whole = viewing ? viewOf(viewing) : (wide ? wideView : defaultView)(width, height, insets)
    const subject = giving ? LANDMARK_AT : active && tileOf(active.ring, active.pos).position // a gift is worth more of the picture than whoever made it
    const close = !viewing && !wide && subject !== undefined && cramped(width, height, insets, giving)
    const view = close ? closeView(whole, subject) : whole
    return { view, framing: frame(view, width, height, insets), close }
  }, [width, height, layout, screen, viewing, wide, covered, active, giving, shot])
  const fitted = useRef(framing.distance)

  useEffect(() => () => director.setHand(false), []) // a canvas that goes takes the hand on it too

  // a new subject is worth letting go of the player's own angle for, and is followed all the way there
  useEffect(() => { Object.assign(hand.current, { taken: false, homing: true }) }, [screen, viewing, wide, recentred, shot])

  // close to, the space in play has to be found again whenever it changes, even where nothing is seen to travel there
  useEffect(() => { if (close && !hand.current.taken) hand.current.homing = true }, [close, active, giving])

  // turning a phone or resizing the window keeps the player's own angle and zoom
  useEffect(() => {
    const orbit = controls.current
    if (hand.current.taken && orbit) {
      camera.position.sub(orbit.target).multiplyScalar(framing.distance / fitted.current).add(orbit.target)
    }
    fitted.current = framing.distance
  }, [camera, framing])

  useFrame(({ clock }, delta) => {
    const orbit = controls.current
    if (!orbit) return
    orbit.enabled = !loan.lent
    if (loan.lent) return
    const { reducedMotion } = useSettings.getState()
    if (shot) {
      if (!dolly.current) (dolly.current = new Dolly()).begin(camera, orbit.target, shift.current)
      const { moving } = useBoard.getState()
      const play = { piece: live.travelling ? live.position : null, waiting: moving.length > 0 }
      dolly.current.move(camera, orbit.target, shift.current, reducedMotion ? { ...shot, seconds: 0, creep: 0 } : shot, framing, play, delta)
      camera.setViewOffset(width, height, (-shift.current.x * width) / 2, (shift.current.y * height) / 2, width, height)
      shift.current.placed = true
      return
    }
    dolly.current = null
    const { holding, taken, homing, releasedAt } = hand.current
    const first = !shift.current.placed
    const settle = (from: number, to: number, speed: number) => (first || reducedMotion ? to : MathUtils.damp(from, to, speed, delta))

    shift.current.x = settle(shift.current.x, framing.shiftX, 3)
    shift.current.y = settle(shift.current.y, framing.shiftY, 3)
    shift.current.placed = true
    camera.setViewOffset(width, height, (-shift.current.x * width) / 2, (shift.current.y * height) / 2, width, height)
    if (holding) return

    offset.subVectors(camera.position, orbit.target)
    if (!taken) {
      const sway = !drifting || reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.09) * SWAY
      spherical.setFromVector3(offset)
      spherical.radius = settle(spherical.radius, framing.distance, 2)
      spherical.theta = turnTowards(spherical.theta, view.azimuth + sway, first ? 1 : 1 - Math.exp(-2 * delta))
      spherical.phi = settle(spherical.phi, Math.PI / 2 - view.elevation, 2)
      offset.setFromSpherical(spherical)
    }

    const closeness = MathUtils.clamp((1 - offset.length() / framing.distance) * 1.7, 0, 0.9)
    const waiting = performance.now() - releasedAt < PATIENCE_MS
    const looking = viewing !== null || wide
    const following = close && !taken
    if (!waiting && (homing || !reducedMotion) && (homing || looking || following || live.travelling || drifting || closeness === 0)) {
      aim.set(...view.centre)
      if (live.travelling && !looking) aim.copy(live.position).multiplyScalar(following ? 1 : Math.max(0.22, closeness)).setY(0)
      step.copy(aim).sub(orbit.target).multiplyScalar(first || reducedMotion ? 1 : 1 - Math.exp(-1.8 * delta))
      orbit.target.add(step)
      if (homing && orbit.target.distanceTo(aim) < HOME) hand.current.homing = false
    }
    camera.position.copy(orbit.target).add(offset)
  }, -2)

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping={false}
      rotateSpeed={0.6}
      zoomSpeed={0.7}
      minPolarAngle={0.12}
      maxPolarAngle={shot ? Math.PI / 2 : 1.36}
      minDistance={shot ? 0 : framing.distance * NEAREST}
      maxDistance={shot ? Infinity : framing.distance * FURTHEST}
      touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
      onStart={() => {
        Object.assign(hand.current, { holding: true, taken: true, homing: false })
        director.setHand(true)
        if (director.visit?.why === 'mine') director.leave('board') // a hand ends a look round that nobody asked for
      }}
      onEnd={() => {
        Object.assign(hand.current, { holding: false, releasedAt: performance.now() })
        director.setHand(false)
      }}
    />
  )
}
