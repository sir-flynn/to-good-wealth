import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useBoard, view } from '../scene/store'
import { useSettings } from '../settings/store'
import { Cards } from '../ui/table/stages/dealt'
import { tableForm } from '../ui/table/places'
import { borrowBoard } from './board'
import { Controls } from './Controls'
import { closeReel } from './door'
import { Ending } from './Ending'
import { endingInsets, type Lies, reelInsets, useFrame } from './frame'
import { momentOf, YOU } from './moments'
import { createProjector, type Projector } from './projector'
import styles from './Reel.module.css'
import { type Beat, SCENES } from './script'
import { Segments } from './Segments'
import { shotFor } from './shots'
import { Scene } from './Scene'
import { useClock } from './useClock'
import { useGestures } from './useGestures'
import { useKeys } from './useKeys'
import { useTitle } from './useTitle'

const DREAM = 'alpine-winter'
const MAKE_ROOM_SECONDS = 1.2 // for the last panel, which comes in at once

/** What a beat has on the table once the dice and the piece have come to rest. */
function liesIn({ show, table }: Beat): Lies | null {
  const { phase, players } = momentOf(show)
  return table ? { ring: players.find(({ id }) => id === YOU)!.ring, dealt: table === 'move' && phase !== 'roll' } : null
}

/** Lends the script the real board for as long as the reel is on. */
function useProjector(): Projector {
  const board = useRef<ReturnType<typeof borrowBoard> | null>(null)
  const [projector] = useState(() => createProjector({
    scenes: SCENES,
    show: (beat, entrance) => board.current?.show(beat, entrance) ?? 0,
    settled: () => useBoard.getState().moving.length === 0,
    still: () => useSettings.getState().reducedMotion,
  }))
  useLayoutEffect(() => {
    board.current = borrowBoard(projector.answer)
    projector.start()
    return () => board.current?.giveBack()
  }, [projector])
  return projector
}

/** What the game is and how it is played, told on the real board with the real cards. */
export function Reel() {
  const projector = useProjector()
  const { scene, beat, count, landed, progress, pressing, over } = useStore(projector.store)
  const still = useSettings((s) => s.reducedMotion)
  const jumps = useBoard((s) => s.jumps)
  const coming = useBoard((s) => s.picture === 'loading')
  const frame = useFrame()
  const form = tableForm(frame.inner.width, frame.inner.height)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [cardsHere, setCardsHere] = useState(false)
  const root = useRef<HTMLElement>(null)
  const again = () => {
    setPaused(false)
    projector.start()
  }
  const toggle = useCallback(() => setPaused((now) => !now), [])
  const turning = { onNext: projector.next, onBack: projector.back, onHold: setHeld }
  const gestures = useGestures(turning)
  const onTable = useGestures({ ...turning, onTap: projector.hurry })

  useTitle('How it works | To Good Wealth')
  const lies = useMemo(() => (over ? null : liesIn(beat)), [beat, over])
  useClock(projector.tick, paused || held || (!cardsHere && landed && Boolean(lies?.dealt))) // on a slow line a card is waited for, and not talked about before it is there
  useKeys({ next: projector.next, back: projector.back, pause: toggle, close: closeReel })
  useEffect(() => root.current?.focus({ preventScroll: true }), [])
  useEffect(() => { void Cards.fetch().then(() => setCardsHere(true)) }, []) // long before the first of them is out

  const dark = beat.cut === 'later' // the camera is already there when the light comes back
  const place = landed ? beat.shot : (beat.via ?? beat.shot)
  useLayoutEffect(() => {
    const insets = over ? endingInsets(frame) : reelInsets(frame, lies)
    useBoard.setState({ shot: { ...shotFor(place, { width: frame.width, height: frame.height, insets }), ...(dark && { seconds: 0 }), ...(over && { seconds: MAKE_ROOM_SECONDS }) } })
  }, [dark, place, lies, over, frame])

  const atDream = place === 'castle'
  useEffect(() => { view(atDream ? DREAM : null) }, [atDream, count, landed])

  return (
    <section ref={root} className={styles.reel} tabIndex={-1} aria-label="How it works" data-form={form}>
      {dark && !still && <div key={`dip ${count}`} className={styles.dip} />}
      <div className={styles.surface} {...(!over && gestures)} />
      {!over && (
        <Scene
          key={`table ${jumps}`}
          beat={beat}
          said={landed ? beat.words : (beat.meanwhile ?? beat.words)}
          live={landed && beat.ask ? (beat.presses ? 'first' : 'all') : undefined}
          pressing={pressing}
          gestures={onTable}
          onTouch={projector.linger}
        />
      )}
      {over && <Ending onAgain={again} />}
      <div className={styles.top}>
        <Segments total={SCENES.length} scene={scene} progress={progress} />
        <Controls paused={paused} playing={!still} over={over} onPause={toggle} onBack={projector.back} onNext={projector.next} onClose={() => closeReel()} />
      </div>
      {scene === 0 && (coming || !still) && <p className={styles.hint} aria-hidden="true">{coming ? 'Setting the scene…' : `${form === 'laptop' ? 'Click' : 'Tap'} to skip ahead. Hold to pause.`}</p>}
    </section>
  )
}
