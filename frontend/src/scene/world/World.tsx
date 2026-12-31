import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { type PerspectiveCamera, Vector3 } from 'three'
import { look as sky } from '../../environment/atmosphere'
import { evening } from '../../environment/useEnvironment'
import { useQuality } from '../../settings/quality'
import type { BoardSide, Journey, Outing } from '../../world'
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
import { useMe } from '../../net/store'
import { useAway } from './away'
import { GlobeDoor } from './GlobeDoor'
import { likely } from './order'
import { theWorld } from './theWorld'
import { useKeys } from './useKeys'
import { useOuting } from './useOuting'

/** Nobody is taken away from what they are reading or writing. */
const BUSY = 'dialog[open], input:focus, textarea:focus'
/** After the board's own camera has been moved, and before whatever looks through it. */
const AFTER_CAMERA = -1.5
/** What a player gets who is needed at the table, or asks to be back for their turn. */
const HURRY_S = 1.5
/** How long the board's camera may take to find the globe first, when it was looking at something else. */
const FINDS_S = 2.5
/** The board's pictures are made anew at their smaller size before anything sets off. */
const SMALLER_MS = 60
const IN_PICTURE = 0.8
const CENTRE = new Vector3(GLOBE.position[0], GLOBE.centre, GLOBE.position[2])
const seen = new Vector3()

export interface Trip {
  outing: Outing
  journey: Journey | null
  ended: Ending | null
  finding: number
  /** The globe they set off from. */
  parts: GlobeParts
  undo: (() => void)[]
}

/** Lets this player press the globe, and go through it to a place in the real world and back. The game goes on meanwhile. */
export function World({ screen }: { screen: Screen }) {
  const gl = useThree(s => s.gl)
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const setEvents = useThree(s => s.setEvents)
  const size = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)
  const quality = useQuality()
  const tell = useMoving('journey')
  const trip = useRef<Trip | null>(null)
  const parts = useRef<GlobeParts | null>(null)
  const latest = useRef(quality)
  latest.current = quality
  const choosing = useAway(s => s.choosing)
  const mine = useMe()?.dreamId
  const nearest = useAway(s => likely(s.destinations, mine))
  const getting = useAway(s => s.getting)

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
  const outings = useOuting(boardSide)

  /** The board is as it was, whether or not they arrived. */
  const finish = useCallback((problem: string | null = null) => {
    const now = trip.current
    if (!now) return
    trip.current = null
    now.journey?.end()
    for (const undo of now.undo.reverse()) undo()
    tell(false)
    outings.leave()
    useAway.setState({ place: null, stage: null, wish: null, problem })
    director.leave('place')
  }, [outings, tell])

  /** The game's panels go only now, when there is nothing left to wait for. */
  const begin = useCallback((placeId: string, ended: Promise<Ending>) => {
    const place = useAway.getState().destinations.find(({ id }) => id === placeId)
    const outing = outings.atHand(placeId)
    if (!place || !outing || !boardGlobe.parts || trip.current) return director.leave('place')
    const mine: Trip = { outing, journey: null, ended: null, finding: 0, parts: boardGlobe.parts, undo: [holdJudgement(), backlog.watch(gl.getContext() as WebGL2RenderingContext)] }
    trip.current = mine
    setEvents({ enabled: false })
    mine.undo.push(() => setEvents({ enabled: true }), () => {
      gl.shadowMap.autoUpdate = true
      thrift.reflection = true
      useDots.setState({ side: 1 })
    })
    useAway.setState({ place, stage: 'turning', getting: null, ready: false, wish: null, choosing: false, problem: null })
    void ended.then(how => { mine.ended = how })
  }, [gl, outings, setEvents])

  /** Has the place that was asked for made ready, however often it has to be made again, and says so. */
  const make = useCallback(() => {
    const { getting: wanted } = useAway.getState()
    if (!wanted) return
    const stillWanted = () => useAway.getState().getting === wanted
    useAway.setState({ ready: false })
    outings.get(wanted.id).then(() => { if (stillWanted()) useAway.setState({ ready: true }) }, error => {
      if (!stillWanted()) return
      console.warn(`The way to ${wanted.name} could not be made.`, error)
      useAway.setState({ getting: null, problem: `${wanted.name} could not be reached just now.` })
    })
  }, [outings])

  useEffect(() => {
    if (!getting) return
    make()
    return () => { if (!trip.current) outings.leave() }
  }, [getting, make, outings])

  // the maps of their own dream are fetched as soon as somebody looks at the list, so that there is little left to wait for
  useEffect(() => {
    if (!choosing || !nearest || trip.current) return
    outings.get(nearest).catch(() => {}) // it is tried again, and told, once they ask to go
    return () => { if (!trip.current && !useAway.getState().getting) outings.leave() }
  }, [choosing, nearest, outings])

  useEffect(() => director.watch(visit => {
    if (visit?.subject.kind === 'place') begin(visit.subject.placeId, visit.ended)
  }), [begin])

  const playing = screen === 'game'
  useEffect(() => {
    if (playing) return
    useAway.setState({ choosing: false, getting: null })
    if (trip.current) trip.current.ended = 'overruled'
  }, [playing])
  useEffect(() => { trip.current?.journey?.resize() }, [size, dpr])

  /** There is no globe to go through any more, or nothing to draw it with. */
  const give = useCallback(() => {
    finish()
    outings.drop()
    parts.current = null // so that the next globe is met afresh, even if it is this one
    useAway.setState({ destinations: [], getting: null })
  }, [finish, outings])

  useEffect(() => {
    const canvas = gl.domElement
    const lost = () => {
      trip.current?.journey?.dropped()
      give()
    }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      give()
    }
  }, [gl, give])

  useKeys(trip)

  /** Where can one go from this globe, if anywhere? */
  const meetGlobe = () => {
    if (boardGlobe.parts === parts.current) return
    if (!boardGlobe.parts) return give() // as when somebody asks for less movement: whoever is away is at the board in the next picture
    if (trip.current) finish()
    const asked = parts.current = boardGlobe.parts
    void theWorld(gl, latest.current.maps).then(({ destinations }) => { if (parts.current === asked) useAway.setState({ destinations }) }, () => {})
  }

  /** Sets off for the place that was asked for, once it is ready and the player is doing nothing else at the table. */
  const setOff = () => {
    const { getting: wanted, ready } = useAway.getState()
    if (!wanted || !ready || trip.current || !director.free || document.querySelector(BUSY)) return
    if (outings.atHand(wanted.id)) director.ask({ kind: 'place', placeId: wanted.id }, 'asked')
    else make() // left for a while, or made for another level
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
    void theWorld(gl, latest.current.maps).then(async world => {
      if (trip.current !== now) return
      const journey = world.depart(place.id, board, stage => useAway.setState({ stage }))
      now.journey = journey
      now.undo.push(stage.take({ draw: (...with_) => journey.draw(...with_), dropped: () => journey.dropped() }))
      const dots = gl.domElement.width * gl.domElement.height
      useDots.setState({ side: Math.min(1, Math.sqrt(world.dotsMoving(latest.current.place) / dots)) })
      await new Promise(resolve => setTimeout(resolve, SMALLER_MS))
      if (trip.current === now) journey.welcome(now.outing)
    }).catch(error => {
      if (trip.current !== now) return
      console.warn(`The way to ${place.name} could not be made.`, error)
      finish(`${place.name} could not be reached just now.`)
    })
  }

  /** What has been asked of a journey since the last picture, by the player or by the table. */
  const steer = ({ ended }: Trip, journey: Journey) => {
    const { wish } = useAway.getState()
    const hurry = ended === 'overruled' || wish === 'hurry' || director.needed
    if (ended && (journey.stage !== 'home' || hurry)) journey.goHome(hurry ? HURRY_S : undefined)
    if (wish !== 'arrive') return
    journey.arrive()
    useAway.setState({ wish: null })
  }

  useFrame((_, delta) => {
    meetGlobe()
    setOff()
    const now = trip.current
    if (!now) return
    tell(!now.journey || now.journey.moving)
    if (!now.journey) {
      if (now.ended) finish()
      else if (!loan.lent) takeHold(now, delta)
      return
    }
    steer(now, now.journey)
    now.journey.step(delta)
    if (now.journey.done) finish()
  }, AFTER_CAMERA)

  return playing ? <GlobeDoor /> : null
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
