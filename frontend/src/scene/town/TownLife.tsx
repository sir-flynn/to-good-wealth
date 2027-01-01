import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Mesh, type Object3D, type PerspectiveCamera } from 'three'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { useLayout } from '../../ui/useLayout'
import { director } from '../camera/director'
import { insetsFor, insetsForTown } from '../camera/insets'
import { loan } from '../camera/loan'
import { elsewhere } from '../compile'
import { finishes } from '../effects/finishing'
import { Label } from '../labels/Label'
import { holdJudgement } from '../pace/FrameTimes'
import { useMoving } from '../pace/useMoving'
import { coveredIn, useBoard } from '../store'
import { grounds, type Island } from './beacon/grounds'
import { GroundsOnBoard } from './beacon/onBoard'
import { Shows } from './beacon/Shows'
import type { TownNews } from './changes'
import { CameraCoach } from './Coach'
import { Escort } from './Escort'
import { follow } from './Follow'
import { coach, useGuide, visitTown } from './guide'
import { boardTowns } from './handle'
import { takeHands } from './hands'
import { prepareEach } from './warmth'
import { CardWatch, type Circumstances, ON_THE_WAY, Visits, WHY_NOT } from './visits'

/** After the board's own camera has been moved, and before whatever looks through it. */
const AFTER_CAMERA = -1.5
const LONGEST_STEP = 0.1
const DRAG_PX = 8
const CLOSED = { open: false, at: null, asked: false, hint: false, missed: null, out: false, refused: null }

const isBusy = () => Boolean(document.activeElement?.matches('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]'))
const people = () => useGame.getState().state?.players.map(({ id }) => id) ?? []
function meshesIn(what: Object3D) {
  const found: Mesh[] = []
  what.traverse((each) => { if (each instanceof Mesh) found.push(each) })
  return found
}
const isStill = () => useSettings.getState().reducedMotion

/** Shows what happens in the towns, and takes this player there and back. Nothing at the table waits for it. */
export function TownLife() {
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const { width, height } = useThree((s) => s.size)
  const layout = useLayout()
  const covered = useBoard(coveredIn)
  const asked = useGuide((s) => s.asked)
  const quality = useQuality()
  const { bloom, arrival } = quality
  const offScreen = finishes(quality)
  const tell = useMoving('town life')
  const ground = useMemo(() => new GroundsOnBoard(), [])
  const shows = useMemo(() => new Shows(Boolean(bloom)), [bloom])
  const visits = useMemo(() => new Visits(director), [])
  const cards = useMemo(() => new CardWatch(), [])
  const flight = useMemo(() => new CameraCoach(camera, () => get().controls as never, ground), [camera, get, ground])
  const escort = useMemo(() => new Escort(visits, flight), [visits, flight])
  const latest = useRef({ shows, movingUntil: (): number => 0, turnedByKey: (_: number): boolean => false })
  latest.current.shows = shows
  const near = useRef<{ playerId: string; end(): void } | null>(null)

  const around = (): Circumstances => {
    const { state, myId, status } = useGame.getState()
    const moving = useBoard.getState().moving.length > 0 || performance.now() < latest.current.movingUntil()
    const looksAt = director.visit?.subject.kind ?? 'town'
    const away = looksAt === 'place' || (loan.lent && !flight.isOut)
    return { state, myId, moving, cutOff: status !== 'open', busy: isBusy(), answered: cards.isAnswered(state), camera: away ? 'away' : looksAt === 'town' ? 'free' : 'taken', now: Date.now() }
  }

  useEffect(() => { Object.assign(flight.room, { width, height, insets: insetsForTown(insetsFor('game', layout, width, height, false, covered), layout, asked) }) }, [flight, width, height, layout, covered, asked])
  useEffect(() => () => shows.dispose(), [shows])

  // The page would stand still while the shaders of the first light were made, so they are made now. Those of a building came with the towns' own.
  useEffect(() => {
    ground.arrival = arrival
    ground.prepared = false
    const target = offScreen ? elsewhere : null
    let wanted = true
    const judgeAgain = holdJudgement()
    void prepareEach(gl, target, scene, camera, meshesIn(shows.group), () => wanted).catch(() => {}).then(() => {
      judgeAgain()
      if (wanted) ground.prepared = true
    })
    return () => {
      wanted = false
      judgeAgain()
    }
  }, [ground, shows, arrival, offScreen, gl, camera, scene])

  useEffect(() => {
    grounds.current = ground
    const see = () => {
      const { state } = useGame.getState()
      cards.see(state)
      if ((!state || state.phase === 'lobby' || state.phase === 'over') && useGuide.getState().missed) useGuide.setState({ missed: null })
    }
    see()
    const stopSeeing = useGame.subscribe(see)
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
        if (mine && (reducedMotion || townVisits === 'none')) useGuide.setState({ missed: { playerId: mine.playerId, block: mine.changes.find(({ beacon }) => beacon)!.block } })
      },
    }, () => !isStill())
    latest.current.movingUntil = following.movingUntil
    coach.current = {
      go(playerId, block) {
        const goes = Boolean(ground.island(playerId)) && visits.go(playerId, around(), block)
        if (goes) useGuide.setState((guide) => ({ missed: guide.missed?.playerId === playerId ? null : guide.missed }))
        return goes
      },
      home: () => escort.end(isStill()),
    }
    return () => {
      following.stop()
      stopSeeing()
      clear()
      flight.giveBack()
      near.current?.end()
      near.current = null
      grounds.current = null
      coach.current = null
      useGuide.setState(CLOSED)
    }
  }, [ground, visits, cards, escort, flight])

  useEffect(() => {
    const hands = takeHands(gl.domElement, { visits, flight, escort, visitMine: () => { visitTown(useGame.getState().myId ?? '') }, still: isStill })
    latest.current.turnedByKey = hands.step
    return hands.stop
  }, [gl, flight, visits, escort])

  /** Tells the towns whose is to be drawn finely, and the page where the camera is. */
  const report = (circumstances: Circumstances) => {
    const { about, trip } = visits
    if (about !== (near.current?.playerId ?? null)) {
      near.current?.end()
      near.current = about ? { playerId: about, end: boardTowns.askNear(about) } : null
    }
    const guide = useGuide.getState()
    const why = visits.whyNot(circumstances)
    const next = {
      open: people().some((id) => ground.island(id)), at: trip?.playerId ?? null, asked: trip?.why === 'asked', hint: flight.stage === 'pausing', out: flight.isOut, refused: why && WHY_NOT[why],
    }
    if (Object.entries(next).some(([what, is]) => guide[what as keyof typeof next] !== is)) useGuide.setState(next)
  }

  useFrame((_, elapsed) => {
    const delta = Math.min(elapsed, LONGEST_STEP)
    const still = isStill()
    const circumstances = around()
    escort.follow(circumstances, still)
    report(circumstances)
    const turning = latest.current.turnedByKey(delta)
    flight.step(delta, still)
    shows.keep(people())
    shows.advance(delta, (playerId) => !circumstances.moving && !visits.awaits(playerId) && (visits.trip?.playerId !== playerId || flight.hasBeenWith(playerId) >= ON_THE_WAY))
    const clearing = ground.tick(delta)
    tell(shows.playing || clearing || turning || flight.isMoving)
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
  const away = useGuide((s) => s.at !== null || s.out)
  const refused = useGuide((s) => s.refused)
  const [hovered, setHovered] = useState<string | null>(null)
  const [, drawnAgain] = useState(0)
  useEffect(() => boardTowns.watch(() => drawnAgain((times) => times + 1)), [])
  const ready = open && !away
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
        {hovered === id && <Label at={[x, high + 0.6, z]} title={id === myId ? 'Your town' : `${name}'s town`} more={refused ?? 'Press to go and look.'} />}
      </group>
    )
  })
}
