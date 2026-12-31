import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { type PerspectiveCamera, Vector3 } from 'three'
import { look as sky } from '../../environment/atmosphere'
import { evening } from '../../environment/useEnvironment'
import { useMe } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import type { BoardSide, Journey } from '../../world'
import type { Screen } from '../camera/insets'
import { director, type Ending } from '../camera/director'
import { loan } from '../camera/loan'
import { finishes } from '../effects/composeFinish'
import { gradeIn } from '../effects/gradeShader'
import { boardGlobe, type GlobeParts } from '../globe/boardGlobe'
import { GLOBE } from '../layout'
import { backlog } from '../pace/backlog'
import { holdJudgement } from '../pace/FrameTimes'
import { useMoving } from '../pace/useMoving'
import { stage } from '../stage/stage'
import { thrift, useDots } from '../stage/thrift'
import { recentre } from '../store'
import { AT_HOME, useAway } from './away'
import { GlobeDoor } from './GlobeDoor'
import { likely } from './order'
import { theWorld } from './theWorld'
import { useKeys } from './useKeys'
import { useOuting } from './useOuting'

/** After the board's own camera has been moved, and before whatever looks through it. */
const AFTER_CAMERA = -1.5
/** What a player gets who is needed at the table. */
const HURRY_S = 1.5
/** How long the board's camera may take to find the globe first, when it was looking at something else. */
const FINDS_S = 2.5
const IN_PICTURE = 0.8
const CENTRE = new Vector3(GLOBE.position[0], GLOBE.centre, GLOBE.position[2])
const seen = new Vector3()

interface Trip { journey: Journey | null; ended: Ending | null; /** On the quick way home already. */ hurried: boolean; finding: number; /** A place that was made earlier is had at hand again first, which can hold up a picture. */ asleep: boolean; /** Of the canvas, as the journey knows it. */ width: number; height: number; /** The globe they set off from. */ parts: GlobeParts; undo: (() => void)[] }

/** Lets this player press the globe, and go through it to a place in the real world and back. The game goes on meanwhile. */
export function World({ screen }: { screen: Screen }) {
  const gl = useThree(s => s.gl)
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const setEvents = useThree(s => s.setEvents)
  const quality = useQuality()
  const tell = useMoving('journey')
  const trip = useRef<Trip | null>(null)
  const parts = useRef<GlobeParts | null>(null)
  const latest = useRef(quality)
  latest.current = quality
  const refused = useSettings(s => !s.world)
  const mine = useMe()?.dreamId
  /** What is to be had at hand: where a journey is about to begin by itself or, while the list is open, where they are most likely to go. */
  const next = useAway(s => s.coming ?? (s.choosing ? likely(s.destinations, mine) : undefined))

  const boardSide = useCallback((): BoardSide | null => boardGlobe.parts && {
    camera, globe: boardGlobe.parts, centre: CENTRE, radius: GLOBE.radius,
    look: () => ({ exposure: gl.toneMappingExposure, finish: gradeIn(finishes(latest.current), latest.current.lighting), keyFrom: sky.keyFrom }),
    evening: share => { evening.share = share },
    pins: share => { boardGlobe.marks = share },
    refresh(reflection, shadows) {
      thrift.reflection = reflection
      gl.shadowMap.autoUpdate = false
      if (shadows) gl.shadowMap.needsUpdate = true
    },
  }, [gl, camera])
  const { get, has, leave, drop } = useOuting(boardSide)

  /** The board is as it was, whether or not they arrived. */
  const finish = useCallback((problem: string | null = null) => {
    const now = trip.current
    if (!now) return
    trip.current = null
    now.journey?.end()
    for (const undo of now.undo.reverse()) undo()
    tell(false)
    leave()
    useAway.setState({ ...AT_HOME, problem })
    director.leave('place')
  }, [leave, tell])

  const begin = useCallback((placeId: string, ended: Promise<Ending>) => {
    const place = useAway.getState().destinations.find(({ id }) => id === placeId)
    if (!place || !boardGlobe.parts || trip.current) {
      if (!trip.current) useAway.setState(AT_HOME)
      return director.leave('place')
    }
    const mine: Trip = { journey: null, ended: null, hurried: false, finding: 0, asleep: has(placeId), width: 0, height: 0, parts: boardGlobe.parts, undo: [holdJudgement(), backlog.watch(gl.getContext() as WebGL2RenderingContext)] }
    trip.current = mine
    setEvents({ enabled: false })
    mine.undo.push(() => setEvents({ enabled: true }), () => {
      gl.shadowMap.autoUpdate = true
      thrift.reflection = true
      useDots.setState({ side: 1 })
    })
    useAway.setState({ place, stage: 'turning', waiting: true, choosing: false, problem: null })
    void ended.then(how => { mine.ended = how })
    const lost = (error: unknown) => {
      if (trip.current !== mine) return
      console.warn(`The way to ${place.name} could not be made.`, error)
      finish(`${place.name} could not be reached just now.`)
    }
    get(placeId).then(async outing => {
      mine.asleep = false
      const world = await theWorld(gl, latest.current.maps)
      if (trip.current !== mine) return
      while (!mine.journey && trip.current === mine) await new Promise(resolve => setTimeout(resolve, 30)) // the globe is still being found
      if (trip.current !== mine) return
      const dots = gl.domElement.width * gl.domElement.height
      useDots.setState({ side: Math.min(1, Math.sqrt(world.dotsMoving(latest.current.place) / dots)) })
      await new Promise(resolve => setTimeout(resolve, 60)) // the board's pictures are made anew at their smaller size before anything sets off
      if (trip.current !== mine) return
      mine.journey?.welcome(outing)
      useAway.setState({ waiting: false })
    }).catch(lost)
  }, [gl, get, has, finish, setEvents])

  // the maps are fetched as soon as somebody looks at the list, or a journey is to come, so that there is little left to wait for
  useEffect(() => {
    if (!next || refused || trip.current) return
    let asked = true
    useAway.setState({ ready: null })
    get(next).then(() => { if (asked) useAway.setState({ ready: next }) }, () => {}) // it is tried again, and told, once they set off
    return () => {
      asked = false
      if (!trip.current) leave()
    }
  }, [next, refused, get, leave])

  // nothing more is fetched from the moment somebody says so, and the places are met again when they change their mind
  useEffect(() => {
    if (!refused) return
    finish()
    drop()
    useAway.setState({ destinations: [], coming: null, ready: null, choosing: false })
    return () => { parts.current = null }
  }, [refused, finish, drop])

  // nobody is about to set off from a page that is out of sight, and what is held for them is large
  useEffect(() => {
    const look = () => {
      if (!document.hidden || trip.current) return
      useAway.setState({ coming: null, ready: null })
      drop()
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [drop])

  useEffect(() => director.watch(visit => {
    if (visit?.subject.kind === 'place') begin(visit.subject.placeId, visit.ended)
  }), [begin])

  const playing = screen === 'game'
  // the end of a game is for everybody to see, and after it a journey may be asked for again
  useEffect(() => {
    useAway.setState({ choosing: false, coming: null })
    if (trip.current) trip.current.ended = 'overruled'
  }, [screen])

  useEffect(() => {
    const canvas = gl.domElement
    const giveUp = () => {
      trip.current?.journey?.dropped()
      finish()
      drop()
      parts.current = null
      useAway.setState({ destinations: [], globe: [], coming: null })
    }
    const lose = () => {
      giveUp()
      useAway.setState({ lost: true })
    }
    canvas.addEventListener('webglcontextlost', lose)
    return () => {
      canvas.removeEventListener('webglcontextlost', lose)
      giveUp()
    }
  }, [gl, finish, drop])

  useKeys(trip)

  /** Where can one go from this globe, if anywhere? */
  const meetGlobe = () => {
    if (refused || boardGlobe.parts === parts.current) return
    parts.current = boardGlobe.parts
    // a finer globe that takes the place of another leads to the same places, and the button for them stays under the keyboard
    if (!parts.current) return useAway.setState({ destinations: [], globe: [] })
    const asked = parts.current
    void theWorld(gl, latest.current.maps).then(({ destinations, globeCredits }) => { if (parts.current === asked) useAway.setState({ destinations, globe: globeCredits }) }, () => {})
  }

  /** Takes the globe and the camera, once the globe is in the picture and the board's own camera has come to rest. */
  const takeHold = (now: Trip, delta: number) => {
    const { visible, still } = watchCamera(camera)
    if (now.finding === 0 && !visible) recentre()
    now.finding += delta || 0.001
    if (!(visible && still && now.finding > delta) && now.finding < FINDS_S) return
    const release = boardGlobe.hold()
    const board = boardSide()
    const place = useAway.getState().place
    if (!release || !board || !place) return finish()
    loan.lent = true
    now.undo.push(() => {
      release()
      loan.lent = false
    })
    void theWorld(gl, latest.current.maps).then(world => {
      if (trip.current !== now) return
      const journey = world.depart(place.id, board, stage => useAway.setState({ stage }))
      now.journey = journey
      now.undo.push(stage.take({ draw: (...with_) => journey.draw(...with_), dropped: () => journey.dropped() }))
    }).catch(() => finish())
  }

  useFrame((_, delta) => {
    meetGlobe()
    const now = trip.current
    if (!now) return
    if (boardGlobe.parts !== now.parts) return finish() // the globe itself has gone, as when somebody asks for less movement
    tell(!now.journey || now.journey.moving)
    if (!now.journey) {
      if (now.ended) finish()
      else if (!loan.lent && !now.asleep) takeHold(now, delta)
      return
    }
    // the canvas gets its new size just before a picture, so this is the first that can be known of it
    const { width, height } = gl.domElement
    if (now.width !== width || now.height !== height) {
      Object.assign(now, { width, height })
      now.journey.resize()
    }
    if (now.ended) goHome(now, now.journey, now.ended === 'overruled' || useAway.getState().quick)
    now.journey.step(delta)
    if (now.journey.done) finish()
  }, AFTER_CAMERA)

  return playing ? <GlobeDoor /> : null
}

/** Somebody who is called while they fly home at leisure is there by a short change of picture. */
function goHome(now: Trip, journey: Journey, quick: boolean) {
  if (journey.stage !== 'home') journey.goHome(quick ? HURRY_S : undefined)
  else if (quick && !now.hurried) journey.arrive()
  now.hurried ||= quick
}

const before = new Vector3()
/** Whether the globe is well within the picture, and whether the camera has all but stopped since it was last asked. */
function watchCamera(camera: PerspectiveCamera) {
  camera.updateMatrixWorld()
  seen.copy(CENTRE).project(camera)
  const moved = before.distanceTo(camera.position)
  before.copy(camera.position)
  return { visible: seen.z < 1 && Math.abs(seen.x) < IN_PICTURE && Math.abs(seen.y) < IN_PICTURE, still: moved < 0.004 }
}
export type { Trip }
