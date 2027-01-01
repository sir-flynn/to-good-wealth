import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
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
import { BACK, CLOSER, Follower, pieceView, turnWithPiece } from './follow'
import { closeView, cramped, defaultView, frame, HOUSE_VIEW, houseReach, NO_INSETS, viewDirection, viewOf, wideView } from './framing'
import { insetsFor, insetsForAlone, insetsForBay, type Screen } from './insets'
import { cameraInsets, type Shot } from './shot'

const PATIENCE_MS = 4000
const SWAY = 0.14
/** How near and how far the player may go, as shares of the usual distance, and how high and how low. */
const NEAREST = 0.38
const FURTHEST = 1.5
const HIGHEST = 0.12
const LOWEST = 1.36
const HOME = 0.05
const MOVED = 0.01
/** As near as this to where it was going, the camera has come to rest. */
const RESTS = 0.05
/** The longest that the camera waits for the room that folded papers leave, in seconds of pictures. */
const UNFOLDS = 1
const LANDMARK_AT: Vec3 = [LANDMARK.x, 0, LANDMARK.z]

const offset = new Vector3()
const grasped = new Vector3()
const aim = new Vector3()
const step = new Vector3()
const spherical = new Spherical()

/** Before a game and after it nothing is asked of anybody, so a window with the room shows the whole bay. */
const showsBay = (screen: Screen, width: number, height: number) => screen !== 'game' && width > height

/** On a phone the papers of the lobby take most of the window, and the canvas has the whole of it only a few pictures after they are folded. What is framed before that is framed again. */
const isUnfolding = (width: number, height: number) => typeof innerWidth === 'number' && (width < innerWidth * 0.8 || height < innerHeight * 0.8)

type Orbit = ComponentRef<typeof OrbitControls>

const houseAt = new Vector3(...HOUSE_VIEW.centre)
/** How near the camera may come from where `offset` has it, hand or no hand: nowhere but round the house are there walls to end up in. */
const leastFrom = (house: boolean) => (house ? houseReach(offset) : 0)
/** Whether the camera turns round the house by now. On the way there, its walls are measured from a point that means nothing to whoever has taken hold. */
const roundHouse = (orbit: Orbit, house: boolean) => house && orbit.target.distanceTo(houseAt) < HOME

/** The controls hold the camera to these in every frame, so they are set only for a hand, and never so tight that taking hold would move it. Round the house, where one may come much closer, its walls are what holds. */
function hold(orbit: Orbit, usual: number, beside: boolean) {
  const house = roundHouse(orbit, beside)
  const { radius, phi } = spherical.setFromVector3(offset.subVectors(orbit.object.position, orbit.target))
  orbit.minDistance = house ? leastFrom(house) : Math.min(usual * NEAREST, radius)
  orbit.maxDistance = Math.max(usual * FURTHEST, radius)
  orbit.minPolarAngle = Math.min(HIGHEST, phi)
  orbit.maxPolarAngle = Math.max(LOWEST, phi)
}

function release(orbit: Orbit) {
  Object.assign(orbit, { minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI })
}

/** Frames the board, the bay or a dream for the window, follows play gently, and stands aside as soon as the player takes hold. */
export function CameraRig({ screen }: { screen: Screen }) {
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const controls = useRef<Orbit>(null)
  /** `leftBay`: it has just ended a look at the whole bay. `zoom`: what the player's own distance has still to be multiplied by, now that the usual one is another. `resting` and `along`: how the hand found the camera. */
  const hand = useRef({ holding: false, taken: false, homing: true, leftBay: false, zoom: 1, releasedAt: -PATIENCE_MS, resting: false, along: false })
  const shift = useRef({ x: 0, y: 0, placed: false })
  const layout = useLayout()
  const viewing = useBoard(s => s.viewing)
  const house = useBoard(s => s.house)
  const asked = useBoard(s => s.wide)
  const alone = useBoard(s => s.alone)
  const cover = useBoard(s => s.cover)
  const recentred = useBoard(s => s.recentred)
  const shot = useBoard(s => s.shot)
  const dolly = useRef<Dolly>(null)
  const follower = useMemo(() => new Follower(), [])
  const turnId = useGame(s => s.state?.turnId)
  const active = useBoard(s => (screen === 'game' && turnId ? s.marked[turnId] : undefined))
  const giving = useGame(s => s.state !== null && isBeingGiven(s.state))
  const drifting = screen === 'welcome' || screen === 'lobby'
  const wide = asked || showsBay(screen, width, height)
  /** What is looked at closely beside the board. */
  const beside = useMemo(() => (viewing ? viewOf(viewing) : house ? HOUSE_VIEW : null), [viewing, house])
  const { view, framing, close } = useMemo(() => {
    if (shot) return { view: shot.view, framing: frame(shot.view, width, height, cameraInsets(shot)), close: false }
    const clear = alone ? insetsForAlone(width, height) : insetsFor(screen, layout, width, height, cover)
    const insets = wide && !beside ? insetsForBay(clear, screen, layout) : clear
    const whole = beside ?? (wide ? wideView : defaultView)(width, height, insets)
    const subject = giving ? LANDMARK_AT : active && tileOf(active.ring, active.pos).position // a gift is worth more of the picture than whoever made it
    const close = !beside && !wide && subject !== undefined && cramped(width, height, insets, giving)
    const view = close ? closeView(whole, subject) : whole
    return { view, framing: frame(view, width, height, insets), close }
  }, [width, height, layout, screen, viewing, beside, wide, alone, cover, active, giving, shot])
  /** Only a laptop's window has so much of the board in view that there is anything to come closer for. */
  const along = useMemo(() => {
    if (layout !== 'laptop' || screen !== 'game' || shot || beside || wide || close) return null
    const nearer = pieceView(view)
    return { view: nearer, framing: frame(nearer, width, height, insetsFor(screen, layout, width, height, cover)) }
  }, [layout, screen, shot, beside, wide, close, view, width, height, cover])
  const seat = useRef({ view, framing })
  seat.current = { view, framing }
  /** Seconds for which the camera has waited for the papers to fold. */
  const unfolding = useRef(0)
  const lent = useRef(false)
  const fitted = useRef({ width, height, distance: framing.distance })

  useEffect(() => () => { director.setHand(false); follower.leave() }, [follower]) // a canvas that goes takes the hand on it too

  // whoever brings the camera back brings it to where it is wanted by then, unless a hand has left it somewhere of its own
  useEffect(() => {
    loan.seat = () => {
      if (hand.current.taken) return null
      const { view, framing: { distance, shiftX, shiftY } } = seat.current
      const target = new Vector3(...view.centre)
      return { position: viewDirection(view).multiplyScalar(distance).add(target), target, shiftX, shiftY }
    }
    return () => { loan.seat = null }
  }, [])

  // A new subject is worth letting go of the player's own angle for, and is followed all the way there, unless it was the player's hand that made way for it.
  // The patience after a hand is for a look round by hand: the press that asks for something else ends it, or the camera would come closer at once and only turn to it seconds later.
  useLayoutEffect(() => {
    const { leftBay } = hand.current
    hand.current.leftBay = false
    if (!leftBay || wide || beside || shot) Object.assign(hand.current, { taken: false, homing: true, zoom: 1, releasedAt: -PATIENCE_MS })
  }, [screen, beside, wide, recentred, shot])

  // close to, the space in play has to be found again whenever it changes, even where nothing is seen to travel there
  useEffect(() => { if (close && !hand.current.taken) hand.current.homing = true }, [close, active, giving])

  useFrame(({ clock }, delta) => {
    const orbit = controls.current
    if (!orbit) return
    orbit.enabled = !loan.lent
    if (loan.lent) {
      lent.current = true
      return follower.leave()
    }
    if (lent.current) {
      lent.current = false
      const { view: lens } = camera // it may come back to another place than it left, with the lens set for that
      if (lens && shift.current.placed) Object.assign(shift.current, { x: (-2 * lens.offsetX) / lens.fullWidth, y: (2 * lens.offsetY) / lens.fullHeight })
    }
    unfolding.current = alone && screen === 'lobby' && isUnfolding(width, height) ? unfolding.current + delta : 0
    if (unfolding.current > 0 && unfolding.current < UNFOLDS) return
    // a turned phone, another size of window, a sheet that opens or folds: whatever changes the usual distance keeps the player's own angle
    // and zoom, also when they were away meanwhile
    const last = fitted.current
    if (last.width !== width || last.height !== height || last.distance !== framing.distance) {
      fitted.current = { width, height, distance: framing.distance }
      const zoom = framing.distance / last.distance
      if (hand.current.taken && last.width === width && last.height === height) hand.current.zoom *= zoom // the picture itself stays as it is, so nothing in it may jump
      else if (hand.current.taken) {
        offset.subVectors(camera.position, orbit.target).multiplyScalar(zoom)
        offset.setLength(Math.max(offset.length(), leastFrom(roundHouse(orbit, beside === HOUSE_VIEW))))
        camera.position.copy(orbit.target).add(offset)
        if (hand.current.holding) hold(orbit, framing.distance, beside === HOUSE_VIEW)
      }
    }
    const { reducedMotion } = useSettings.getState()
    const going = follower.step(along !== null && !reducedMotion && !hand.current.taken, delta)
    if (going) {
      const nearer = going === 'along' && along
      if (nearer) turnWithPiece(nearer.view, view)
      if (!dolly.current) (dolly.current = new Dolly()).begin(camera, orbit.target, shift.current)
      const to: Shot = nearer ? { view: nearer.view, insets: NO_INSETS, seconds: CLOSER, follow: true } : { view, insets: NO_INSETS, seconds: BACK }
      dolly.current.move(camera, orbit.target, shift.current, to, (nearer || { framing }).framing, { piece: nearer ? live.position : null, waiting: false }, delta)
      camera.setViewOffset(width, height, (-shift.current.x * width) / 2, (shift.current.y * height) / 2, width, height)
      hand.current.homing = true // for whatever is left of the way, whenever this ends
      return
    }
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
    if (holding) {
      if (roundHouse(orbit, beside === HOUSE_VIEW)) hold(orbit, framing.distance, true) // how near it may be differs from side to side
      return
    }

    offset.subVectors(camera.position, orbit.target)
    if (!taken) {
      const sway = !drifting || reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.09) * SWAY
      spherical.setFromVector3(offset)
      spherical.radius = settle(spherical.radius, framing.distance, 2)
      spherical.theta = turnTowards(spherical.theta, view.azimuth + sway, first ? 1 : 1 - Math.exp(-2 * delta))
      spherical.phi = settle(spherical.phi, Math.PI / 2 - view.elevation, 2)
      offset.setFromSpherical(spherical)
    } else {
      const goal = Math.max(offset.length() * hand.current.zoom, leastFrom(beside === HOUSE_VIEW))
      offset.setLength(settle(offset.length(), goal, 2))
      hand.current.zoom = goal / offset.length()
    }

    const closeness = MathUtils.clamp((1 - offset.length() / framing.distance) * 1.7, 0, 0.9)
    const waiting = performance.now() - releasedAt < PATIENCE_MS
    const looking = beside !== null || wide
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
      touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
      onStart={() => {
        grasped.copy(camera.position)
        const usual = controls.current ? framing.distance / controls.current.getDistance() : 1
        const { taken, homing } = hand.current
        if (!taken) fitted.current = { width, height, distance: framing.distance } // what changed before a hand took hold is not its own
        const along = follower.dismiss()
        const resting = !taken && !homing && Math.abs(usual - 1) < RESTS
        // from beside a piece it goes back to the usual distance, at the angle that the hand leaves it at
        Object.assign(hand.current, { holding: true, taken: true, homing: along, along, resting, ...(along && { zoom: usual }) })
        if (controls.current && !shot) hold(controls.current, framing.distance, beside === HOUSE_VIEW)
        director.setHand(true)
        if (director.visit?.why !== 'mine' || director.visit.subject.kind !== 'board') return
        // the camera may still have been on its way out, and is to come in to the usual distance from wherever it was
        Object.assign(hand.current, { leftBay: true, resting: false, zoom: usual })
        director.leave('board') // a hand ends a look round that nobody asked for
      }}
      onEnd={() => {
        const turned = grasped.distanceTo(camera.position) > MOVED
        const { along, resting, taken } = hand.current
        if (!turned && (along || resting)) Object.assign(hand.current, { taken: false, zoom: 1 }) // no more than a press, which does not take the view
        if (screen === 'game' && !shot && turned) useBoard.setState(s => ({ turned: s.turned + 1 })) // a tap on a space moves nothing
        Object.assign(hand.current, { holding: false, ...(taken && { releasedAt: performance.now() }) }) // what was asked for meanwhile has the view, and waits for nothing
        if (controls.current) release(controls.current)
        director.setHand(false)
      }}
    />
  )
}
