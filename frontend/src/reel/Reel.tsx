import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useBoard, view } from '../scene/store'
import { useSettings } from '../settings/store'
import { useLayout } from '../ui/useLayout'
import { borrowBoard } from './board'
import { Controls } from './Controls'
import { closeReel } from './door'
import { Ending } from './Ending'
import { endingInsets, reelInsets } from './insets'
import { createProjector, type Projector } from './projector'
import styles from './Reel.module.css'
import { SCENES } from './script'
import { Cards } from '../ui/table/stages/dealt'
import { Segments } from './Segments'
import { shotFor } from './shots'
import { Table } from './Table'
import { useClock } from './useClock'
import { useGestures } from './useGestures'
import { useKeys } from './useKeys'
import { useTitle } from './useTitle'
import { useWindowSize } from './useWindowSize'

const DREAM = 'alpine-winter'
const MAKE_ROOM_SECONDS = 1.2 // for the last panel, which comes in at once

/** Keeps the last word off a line of its own, and a last sentence of a few words whole. */
const together = (words: string) => words.replace(/(?<=\. ).{1,14}$|\S+ \S+$/, (end) => end.replaceAll(' ', '\u00a0'))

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
  const covered = useBoard((s) => s.covered)
  const jumps = useBoard((s) => s.jumps)
  const layout = useLayout()
  const { width, height } = useWindowSize()
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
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
  useClock(projector.tick, paused || held)
  useKeys({ next: projector.next, back: projector.back, pause: toggle, close: closeReel })
  useEffect(() => root.current?.focus({ preventScroll: true }), [])
  useEffect(() => { void Cards.fetch() }, []) // long before the first of them is out

  const table = Boolean(beat.table) && !over
  const dark = beat.cut === 'later' // the camera is already there when the light comes back
  const place = landed ? beat.shot : (beat.via ?? beat.shot)
  useLayoutEffect(() => {
    const insets = over ? endingInsets(layout, width, covered) : reelInsets(layout, width, height, table)
    useBoard.setState({ shot: { ...shotFor(place, { width, height, insets }), ...(dark && { seconds: 0 }), ...(over && { seconds: MAKE_ROOM_SECONDS }) } })
  }, [dark, place, table, over, covered, layout, width, height])

  const said = landed ? beat.words : (beat.meanwhile ?? beat.words)
  const atDream = place === 'castle'
  useEffect(() => { view(atDream ? DREAM : null) }, [atDream, count, landed])

  return (
    <main ref={root} className={styles.reel} tabIndex={-1} aria-label="How it works" data-layout={layout}>
      {dark && !still && <div key={`dip ${count}`} className={styles.dip} />}
      <div className={styles.surface} {...(!over && gestures)} />
      {!over && <p className={styles.words} aria-live="polite"><span key={said}>{together(said)}</span></p>}
      {!over && (
        <Table
          key={`table ${jumps}`}
          out={table}
          live={landed && beat.ask ? (beat.presses ? 'first' : 'all') : undefined}
          pressing={pressing}
          nudge={beat.nudge}
          gestures={onTable}
          onTouch={projector.linger}
        />
      )}
      <div className={styles.top} data-over={over}>
        <Segments total={SCENES.length} scene={scene} progress={progress} />
        <Controls paused={paused} playing={!over && !still} onPause={toggle} onClose={() => closeReel()} />
      </div>
      {!over && (
        <div className={still ? styles.pace : styles.quiet}>
          <button type="button" className="button" onClick={projector.back}>Back</button>
          <button type="button" className="button" onClick={projector.next}>Next</button>
        </div>
      )}
      {scene === 0 && !still && <p className={styles.hint} aria-hidden="true">{layout === 'laptop' ? 'Click to skip ahead. Hold to pause.' : 'Tap to skip ahead. Hold to pause.'}</p>}
      {over && <Ending onAgain={again} />}
    </main>
  )
}
