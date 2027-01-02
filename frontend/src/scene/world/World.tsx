import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { type PerspectiveCamera, Vector3 } from 'three'
import { look as sky } from '../../environment/atmosphere'
import { evening } from '../../environment/useEnvironment'
import { useMe } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import type { BoardSide, Journey, Outing } from '../../world'
import type { Screen } from '../camera/insets'
import { director, type Ending } from '../camera/director'
import { loan } from '../camera/loan'
import { finishes } from '../effects/finishing'
import { gradeIn } from '../effects/gradeShader'
import { boardGlobe, type GlobeParts } from '../globe/boardGlobe'
import { GLOBE } from '../layout'
import { backlog } from '../pace/backlog'
import { holdJudgement } from '../pace/FrameTimes'
import { useMoving } from '../pace/useMoving'
import { stage } from '../stage/stage'
import { thrift, useDots } from '../stage/thrift'
import { recentre, useBoard } from '../store'
import { AT_HOME, type Away, useAway } from './away'
import { likely } from './order'
import { isBusy, setOff } from './setOff'
import { theWorld } from './theWorld'
import { useKeys } from './useKeys'
import { useOuting } from './useOuting'

/** After the board's own camera has been moved, and before whatever looks through it. */
const AFTER_CAMERA = -1.5
/** What a player gets who is needed at the table, or asks to be back for their turn. */
const HURRY_S = 1.5
/** How long the board's camera may take to find the globe first, when it was looking at something else. */
const FINDS_S = 2.5
/** The board's pictures are made anew at their smaller size before anything sets off. */
const SMALLER_MS = 60
/** A place that could not be made for a journey that nobody asked for is tried again after these, and then left alone until somebody asks for it. */
const AGAIN_MS = [30_000, 120_000]
const IN_PICTURE = 0.8
/** Radians a second, from the globe. A camera that is slower has come to rest: in the lobby it always drifts a little to and fro, and nobody waits for that to end. */
const RESTS = 0.015
const CENTRE = new Vector3(GLOBE.position[0], GLOBE.centre, GLOBE.position[2])
const seen = new Vector3()

export interface Trip {
  outing: Outing
  journey: Journey | null
  ended: Ending | null
  finding: number
  /** Of the canvas, as the journey knows it. */
  width: number
  height: number
  /** The globe they set off from. */
  parts: GlobeParts
  undo: (() => void)[]
}

/** What is to be had at hand: what they asked for, where a journey is about to begin by itself or, while the list is open, where they are most likely to go. */
const wantedOf = ({ getting, coming, choosing, destinations }: Away, dream: string | undefined) => getting?.id ?? coming ?? (choosing ? likely(destinations, dream) : undefined)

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
  const me = useMe()
  const mine = me?.dreamId
  const next = useAway(s => wantedOf(s, mine))
  const getting = useAway(s => s.getting)
  const tries = useRef(0)
  const again = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** How often each place could not be made since it last could. */
  const failures = useRef(new Map<string, number>())

  const boardSide = useCallback((): BoardSide | null => boardGlobe.parts && {
    camera, globe: boardGlobe.parts, centre: CENTRE, radius: GLOBE.radius,
    look: () => ({ exposure: gl.toneMappingExposure, finish: gradeIn(finishes(latest.current), latest.current.lighting), keyFrom: sky.keyFrom }),
    evening: share => { evening.share = share },
    pins: share => { boardGlobe.marks = share },
    still: () => useSettings.getState().reducedMotion,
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
    useAway.setState({ ...AT_HOME, problem })
    director.leave('place')
  }, [outings, tell])

  /** The game's panels go only now, when there is nothing left to wait for. */
  const begin = useCallback((placeId: string, ended: Promise<Ending>) => {
    const place = useAway.getState().destinations.find(({ id }) => id === placeId)
    const outing = trip.current ? null : outings.take(placeId)
    if (!place || !outing || !boardGlobe.parts || trip.current) {
      if (!trip.current) useAway.setState(({ getting, ready }) => ({ ...AT_HOME, ready: getting && ready })) // it is made again, and tried again
      return director.leave('place')
    }
    const mine: Trip = { outing, journey: null, ended: null, finding: 0, width: 0, height: 0, parts: boardGlobe.parts, undo: [holdJudgement(), backlog.watch(gl.getContext() as WebGL2RenderingContext)] }
    trip.current = mine
    setEvents({ enabled: false })
    mine.undo.push(() => setEvents({ enabled: true }), () => {
      gl.shadowMap.autoUpdate = true
      thrift.reflection = true
      useDots.setState({ side: 1 })
    })
    useAway.setState({ place, stage: 'turning', getting: null, coming: null, ready: null, wish: null, choosing: false, problem: null })
    void ended.then(how => { mine.ended = how })
  }, [gl, outings, setEvents])

  /** Has a place made ready, however often it has to be made again, and says so. */
  const make = useCallback((id: string) => {
    const mine = ++tries.current
    clearTimeout(again.current)
    useAway.setState({ ready: null })
    const failed = failures.current.get(id) ?? 0
    if (failed > AGAIN_MS.length && useAway.getState().getting?.id !== id) return useAway.setState({ hopeless: id })
    useAway.setState({ hopeless: null })
    outings.get(id).then(() => {
      failures.current.delete(id)
      if (tries.current === mine) useAway.setState({ ready: id })
    }, error => {
      if (tries.current !== mine) return
      const { getting: asked } = useAway.getState()
      failures.current.set(id, failed + 1)
      if (asked?.id !== id) {
        if (failed < AGAIN_MS.length) again.current = setTimeout(() => make(id), AGAIN_MS[failed])
        else useAway.setState({ hopeless: id })
        return
      }
      console.warn(`The way to ${asked.name} could not be made.`, error)
      useAway.setState({ getting: null, problem: `${asked.name} could not be reached just now.` })
    })
  }, [outings])

  // made for another level, it is made again at once, and somebody who asks for what is being made for them already goes on with that
  useEffect(() => {
    if (!next || refused || trip.current) return
    make(next)
    return () => {
      tries.current++
      clearTimeout(again.current)
      if (!trip.current && wantedOf(useAway.getState(), mine) !== next) outings.leave()
    }
  }, [next, getting, mine, quality.place, refused, make, outings])

  useEffect(() => director.watch(visit => {
    if (visit?.subject.kind === 'place') begin(visit.subject.placeId, visit.ended)
  }), [begin])

  // the end of a game is for everybody to see, and after it a journey may be asked for again
  const shown = useRef(screen)
  useEffect(() => {
    if (shown.current === screen) return // this part may come after the page, when somebody has the list open already
    shown.current = screen
    useAway.setState({ choosing: false, getting: null, coming: null })
    if (trip.current) trip.current.ended = 'overruled'
  }, [screen])

  /** There is no globe to go through any more, or nothing to draw it with. */
  const give = useCallback(() => {
    finish()
    outings.drop()
    parts.current = null // so that the next globe is met afresh, even if it is this one
    useAway.setState({ destinations: [], globe: [], getting: null, coming: null, ready: null })
  }, [finish, outings])

  // nothing more is fetched from the moment somebody says so, and the places are met again when they change their mind
  useEffect(() => {
    if (!refused) return
    give()
    useAway.setState({ choosing: false })
  }, [refused, give])

  // nobody sets off by themselves from a page that is out of sight, and what is held for them is large. Whoever asked to go still means to
  useEffect(() => {
    let dropped = false
    const look = () => {
      if (trip.current) return
      if (!document.hidden) {
        const id = wantedOf(useAway.getState(), mine)
        if (dropped && id && !refused) make(id)
        dropped = false
        return
      }
      if (useAway.getState().getting) return
      tries.current++ // or what is stopped here would count as failed, and be made again out of sight
      clearTimeout(again.current)
      dropped = true
      useAway.setState({ coming: null, ready: null })
      outings.drop()
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [outings, make, mine, refused])

  useEffect(() => {
    const canvas = gl.domElement
    const lost = () => {
      trip.current?.journey?.dropped()
      give()
      useAway.setState({ lost: true })
    }
    canvas.addEventListener('webglcontextlost', lost)
    if (gl.getContext().isContextLost()) lost() // before this part was here to be told
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      give()
    }
  }, [gl, give])

  useKeys(trip)

  /** Where can one go from this globe, if anywhere? */
  const meetGlobe = () => {
    if (refused || boardGlobe.parts === parts.current) return
    if (!boardGlobe.parts) return give() // as when somebody asks for less movement: whoever is away is at the board in the next picture
    // a finer globe that takes the place of another leads to the same places, and the button for them stays under the keyboard
    const asked = parts.current = boardGlobe.parts
    void theWorld(gl, latest.current.maps).then(({ destinations, globeCredits }) => { if (parts.current === asked) useAway.setState({ destinations, globe: globeCredits }) }, () => {})
  }

  /** Sets off for the place that was asked for, once it is ready and the player is doing nothing else at the table. */
  const goWhenReady = () => {
    const { getting: wanted, ready, folded } = useAway.getState()
    if (!wanted || ready !== wanted.id || folded || trip.current || loan.lent || !director.free || isBusy() || (me && useBoard.getState().moving.includes(me.id))) return
    if (outings.atHand(wanted.id)) void setOff(wanted.id)
    else make(wanted.id) // left for a while, or made for another globe
  }

  /** Takes the globe and the camera, once the globe is in the picture and the board's own camera has come to rest. */
  const takeHold = (now: Trip, delta: number) => {
    const { visible, still } = watchCamera(camera, delta)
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
    goWhenReady()
    const now = trip.current
    if (!now) return
    if (boardGlobe.parts !== now.parts) return finish() // the globe itself has gone, as when the graphics card gives up
    tell(!now.journey || now.journey.moving)
    if (!now.journey) {
      if (now.ended) finish()
      else if (!loan.lent) takeHold(now, delta)
      return
    }
    // the canvas gets its new size just before a picture, so this is the first that can be known of it
    const { width, height } = gl.domElement
    if (now.width !== width || now.height !== height) {
      Object.assign(now, { width, height })
      now.journey.resize()
    }
    steer(now, now.journey)
    now.journey.step(delta)
    if (now.journey.done) finish()
  }, AFTER_CAMERA)

  return null
}

const before = new Vector3()
/** Whether the globe is well within the picture, and whether the camera has all but stopped since it was last asked. */
function watchCamera(camera: PerspectiveCamera, delta: number) {
  camera.updateMatrixWorld()
  seen.copy(CENTRE).project(camera)
  const moved = before.distanceTo(camera.position)
  before.copy(camera.position)
  return { visible: seen.z < 1 && Math.abs(seen.x) < IN_PICTURE && Math.abs(seen.y) < IN_PICTURE, still: moved < RESTS * delta * camera.position.distanceTo(CENTRE) }
}
