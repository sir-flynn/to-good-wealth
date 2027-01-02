import { type RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useMe, useMyMove } from '../../net/store'
import type { DinnerStage } from '../../scene/skyDinner/evening'
import { leaveDinner, satDown, setDinnerCover, skipToTable, useEvening } from '../../scene/skyDinner/evening'
import { Button } from '../common/Button'
import { Notices } from '../common/Notices'
import more from '../common/more.module.css'
import text from '../common/text.module.css'
import { Answers } from '../table/Answers'
import { useAction } from '../turn/useAction'
import { useLayout } from '../useLayout'
import styles from './AtDinner.module.css'
import { CameOf } from './CameOf'
import { Chairs } from './Chairs'
import { useSeated } from './useSeated'
import { saidOnTheWay, seatsOf, shortOf } from './words'

export { Chairs } from './Chairs'
export { InvitationCard } from './InvitationCard'
export { PictureOfDinner } from './PictureOfDinner'

/** A press so soon after the card came was meant for the picture, to be there at once. */
const TOO_SOON_MS = 400
const ARRIVED = 'You are at a table for ten on a glass balcony, high on the side of a tower. The city runs away below you to the water, in late sun.'

/** Tells the scene what stands over its picture, for as long as it does, so that the table is framed beside it. */
function useCover(ref: RefObject<HTMLElement | null>) {
  const layout = useLayout()
  useLayoutEffect(() => {
    const look = () => {
      const { right, top } = ref.current!.getBoundingClientRect()
      const none = { top: 0, right: 0, bottom: 0, left: 0 }
      setDinnerCover(layout === 'portrait' ? { ...none, bottom: innerHeight - top } : { ...none, left: right })
    }
    look()
    const watch = new ResizeObserver(look)
    watch.observe(ref.current!)
    addEventListener('resize', look)
    return () => {
      watch.disconnect()
      removeEventListener('resize', look)
    }
  }, [ref, layout])
  useEffect(() => () => setDinnerCover(null), [])
}

/** Escape is the way home at any time, and a press on the picture, Enter or the space bar is the way to the table while they go up. A button that has the keyboard keeps its own meaning. */
function useKeys(stage: DinnerStage | null) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.repeat || document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') leaveDinner()
      else if (stage === 'up' && (event.key === 'Enter' || event.key === ' ') && !(event.target instanceof Element && event.target.closest('button'))) skipToTable()
      else return
      event.preventDefault()
    }
    const press = ({ target }: PointerEvent) => { if (stage === 'up' && target instanceof Element && !target.closest('button, [data-on]')) skipToTable() }
    addEventListener('keydown', key)
    addEventListener('pointerdown', press)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('pointerdown', press)
    }
  }, [stage])
}

/** All that stands over the picture of an evening in the sky. The game goes on meanwhile, and nobody waits. */
export function AtDinner() {
  const stage = useEvening((evening) => evening.stage)
  const [id] = useState(() => useEvening.getState().id)
  const seated = useSeated(id)
  const mine = useMyMove()
  const ref = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => back.current?.focus({ preventScroll: true }), [])
  useCover(ref)
  useKeys(stage)
  const there = stage === 'table' || stage === 'after'
  const dined = seated.reply?.kind === 'dined'
  useEffect(() => { if (stage === 'table' && dined) satDown() }, [stage, dined])
  return (
    <aside className={styles.away} aria-label="At dinner, away from the board">
      <div className={styles.notices}><Notices /></div>
      <div ref={ref} className={styles.column}>
        <div className={styles.bar} data-on="paper">
          <Button ref={back} onClick={leaveDinner}>Back to the board</Button>
          {stage === 'up' && <Button onClick={skipToTable}>Straight to the table</Button>}
          <p role="status" className={styles.said}>
            <strong>{saidOnTheWay(stage)}{mine && '. It is your turn at the table.'}</strong>
            {seated.table && stage !== 'home' && <span> You can still choose on your next turn.</span>}
          </p>
        </div>
        {there && (seated.table || seated.reply) && <Card {...seated} />}
      </div>
      <p role="status" className={text.hidden}>{there && ARRIVED}</p>
    </aside>
  )
}

/** The chairs, and then what came of the one they took. */
function Card({ table, reply, title }: ReturnType<typeof useSeated>) {
  const head = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const { act, busy } = useAction()
  const cash = useMe()?.cash ?? 0
  const [came] = useState(() => performance.now())
  const answered = reply !== null
  const short = table && shortOf(table, cash) // with the words, so that no seat is pushed off a small window
  useEffect(() => heading.current?.focus({ preventScroll: true }), [answered]) // the button that had it goes with the answer
  return (
    <section className={styles.card} data-on="paper" aria-labelledby={head}>
      <h2 ref={heading} id={head} tabIndex={-1} className={styles.title}>{title}</h2>
      <div className={`${styles.words} ${more.more}`}>{short && <p className={text.quiet}>{short}</p>}{table ? <Chairs table={table} /> : reply && <CameOf reply={reply} />}</div>
      {table && <div className={styles.seats}><Answers stacked busy={busy} answers={seatsOf(table, cash, (action) => { if (performance.now() - came > TOO_SOON_MS) act(action) })} /></div>}
    </section>
  )
}
