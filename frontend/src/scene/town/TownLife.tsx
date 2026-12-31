import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PerspectiveCamera } from 'three'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { useLayout } from '../../ui/useLayout'
import { director } from '../camera/director'
import { insetsFor } from '../camera/insets'
import { Label } from '../labels/Label'
import { useMoving } from '../pace/useMoving'
import { useBoard } from '../store'
import { grounds, type Island } from './beacon/grounds'
import { GroundsOnBoard } from './beacon/onBoard'
import { Shows } from './beacon/Shows'
import type { TownNews } from './changes'
import { CameraCoach } from './Coach'
import { follow } from './Follow'
import { coach, useGuide, visitTown } from './guide'
import { boardTowns } from './handle'
import { type Circumstances, isCalled, ON_THE_WAY, Visits } from './visits'

/** After the board's own camera has been moved, and before whatever looks through it. */
const AFTER_CAMERA = -1.5
const LONGEST_STEP = 0.1
const DRAG_PX = 8
const [TURNS, TILTS, SCROLLS] = [0.005, 0.004, 0.0012]
/** How long somebody who was not taken there is asked whether they would like to see it. */
const MISSED_MS = 8000

const isBusy = () => Boolean(document.activeElement?.matches('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]'))
const people = () => useGame.getState().state?.players.map(({ id }) => id) ?? []

/** Shows what happens in the towns, and takes this player there and back. Nothing at the table waits for it. */
export function TownLife() {
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const { width, height } = useThree((s) => s.size)
  const layout = useLayout()
  const covered = useBoard((s) => s.covered)
  const { bloom } = useQuality()
  const tell = useMoving('town life')
  const ground = useMemo(() => new GroundsOnBoard(people), [])
  const shows = useMemo(() => new Shows(Boolean(bloom)), [bloom])
  const visits = useMemo(() => new Visits(director), [])
  const flight = useMemo(() => new CameraCoach(camera, () => get().controls as never, ground), [camera, get, ground])
  const latest = useRef({ shows, movingUntil: (): number => 0 })
  latest.current.shows = shows
  const near = useRef<{ playerId: string; end(): void } | null>(null)
  const trip = useRef(visits.trip)

  const around = (): Circumstances => {
    const { state, myId } = useGame.getState()
    const moving = useBoard.getState().moving.length > 0 || performance.now() < latest.current.movingUntil()
    return { state, myId, moving, busy: isBusy(), now: Date.now() }
  }

  useEffect(() => { Object.assign(flight.room, { width, height, insets: insetsFor('game', layout, width, height, false, covered) }) }, [flight, width, height, layout, covered])
  useEffect(() => () => shows.dispose(), [shows])

  useEffect(() => {
    grounds.current = ground
    let forget: ReturnType<typeof setTimeout> | undefined
    const clear = () => {
      visits.clear()
      latest.current.shows.clear()
      ground.clear()
    }
    const following = follow({
      clear,
      news(news: TownNews[]) {
        const { reducedMotion, townVisits } = useSettings.getState()
        for (const each of news) latest.current.shows.add(each, reducedMotion)
        const circumstances = around()
        visits.hear(news, reducedMotion ? 'none' : townVisits, circumstances)
        const mine = news.find(({ playerId, changes }) => playerId === circumstances.myId && changes.some(({ beacon }) => beacon))
        if (!mine || (!reducedMotion && townVisits !== 'none')) return
        clearTimeout(forget)
        useGuide.setState({ missed: { playerId: mine.playerId, block: mine.changes.find(({ beacon }) => beacon)!.block } })
        forget = setTimeout(() => useGuide.setState({ missed: null }), MISSED_MS)
      },
    }, () => !useSettings.getState().reducedMotion)
    latest.current.movingUntil = following.movingUntil
    coach.current = {
      go(playerId, block) {
        useGuide.setState({ missed: null, hint: false })
        return Boolean(ground.island(playerId)) && visits.go(playerId, around(), block)
      },
      home: () => visits.end(),
    }
    return () => {
      following.stop()
      clearTimeout(forget)
      clear()
      flight.giveBack()
      near.current?.end()
      near.current = null
      grounds.current = null
      coach.current = null
      useGuide.setState({ open: false, at: null, asked: false, hint: false, missed: null })
    }
  }, [ground, visits, flight])

  // A hand on the picture, or a key: it makes way, or looks round for somebody who asked to be there.
  useEffect(() => {
    const canvas = gl.domElement
    const fingers = new Map<number, { x: number; y: number }>()
    const apart = () => { const [a, b] = [...fingers.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
    const touch = () => {
      if (flight.stage === 'pausing') return void visitTown(useGame.getState().myId ?? '')
      visits.touched()
    }
    const down = ({ pointerId, clientX: x, clientY: y }: PointerEvent) => { fingers.set(pointerId, { x, y }); touch() }
    const move = ({ pointerId, clientX: x, clientY: y }: PointerEvent) => {
      const was = fingers.get(pointerId)
      if (!was) return
      const before = apart()
      fingers.set(pointerId, { x, y })
      if (visits.trip?.why !== 'asked') return
      if (fingers.size > 1) flight.turn(0, 0, before / Math.max(1, apart()))
      else flight.turn((was.x - x) * TURNS, (y - was.y) * TILTS)
    }
    const up = ({ pointerId }: PointerEvent) => { fingers.delete(pointerId) }
    const wheel = ({ deltaY }: WheelEvent) => {
      touch()
      if (visits.trip?.why === 'asked') flight.turn(0, 0, Math.exp(deltaY * SCROLLS))
    }
    const press = ({ key, repeat }: KeyboardEvent) => {
      if (repeat) return
      if (key === 'Escape') visits.end()
      visits.touched()
    }
    canvas.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, { passive: true })
    addEventListener('keydown', press)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
      removeEventListener('keydown', press)
    }
  }, [gl, flight, visits])

  /** Sets the camera off, or home, when the visit has changed. */
  const follows = (circumstances: Circumstances, jump: boolean) => {
    const now = visits.trip
    if (now !== trip.current) {
      trip.current = now
      if (now && !flight.go(now, jump)) visits.end()
      else if (!now) flight.goHome({ called: isCalled(circumstances, { asked: false, since: circumstances.state?.turnNo ?? null }), jump, pauses: useGuide.getState().at === circumstances.myId && !useGuide.getState().asked })
    }
    // on the way home there is no lease, so whatever comes next has it hurry
    if (!now && flight.stage === 'pausing' && (director.visit || isCalled(circumstances, { asked: false, since: circumstances.state?.turnNo ?? null }))) flight.goHome({ called: true, jump, pauses: false })
    const about = visits.about
    if (about !== (near.current?.playerId ?? null)) {
      near.current?.end()
      near.current = about ? { playerId: about, end: boardTowns.askNear(about) } : null
    }
    const guide = useGuide.getState()
    const next = { open: people().some((id) => ground.island(id)), at: now?.playerId ?? null, asked: now?.why === 'asked', hint: flight.stage === 'pausing' }
    if (next.open !== guide.open || next.at !== guide.at || next.asked !== guide.asked || next.hint !== guide.hint) useGuide.setState(next)
  }

  useFrame((_, elapsed) => {
    const delta = Math.min(elapsed, LONGEST_STEP)
    const { reducedMotion } = useSettings.getState()
    const circumstances = around()
    visits.look(circumstances)
    follows(circumstances, reducedMotion)
    flight.step(delta, reducedMotion)
    shows.keep(people())
    shows.advance(delta, (playerId) => !circumstances.moving && !visits.awaits(playerId) && (visits.trip?.playerId !== playerId || flight.hasBeenWith(playerId) >= ON_THE_WAY))
    const clearing = ground.tick(delta)
    tell(shows.playing || clearing || flight.isOut)
  }, AFTER_CAMERA)

  return (
    <>
      <primitive object={shows.group} />
      <Doors />
    </>
  )
}

/** Every town can be pressed, and says whose it is when it is pointed at. */
function Doors() {
  const players = useGame((s) => s.state?.players)
  const myId = useGame((s) => s.myId)
  const open = useGuide((s) => s.open)
  const at = useGuide((s) => s.at)
  const [hovered, setHovered] = useState<string | null>(null)
  const [, drawnAgain] = useState(0)
  useEffect(() => boardTowns.watch(() => drawnAgain((times) => times + 1)), [])
  const ready = open && at === null
  useEffect(() => {
    if (!ready || !hovered) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [ready, hovered])

  if (!ready || !players) return null
  return players.map(({ id, name }) => {
    const island: Island | null | undefined = grounds.current?.island(id)
    if (!island) return null
    const { at: { x, z }, reach, high } = island
    const press = (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      if (event.delta >= DRAG_PX) return
      audio.play('ui-click')
      setHovered(null)
      visitTown(id)
    }
    const point = (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      if (event.pointerType === 'mouse') setHovered(id)
    }
    return (
      <group key={id}>
        <mesh visible={false} position={[x, high / 2, z]} onClick={press} onPointerMove={point} onPointerOut={() => setHovered((was) => (was === id ? null : was))}>
          <cylinderGeometry args={[reach * 0.9, reach * 0.9, high, 20]} />
        </mesh>
        {hovered === id && <Label at={[x, high + 0.6, z]} title={id === myId ? 'Your town' : `${name}'s town`} more="Press to go and look." />}
      </group>
    )
  })
}
