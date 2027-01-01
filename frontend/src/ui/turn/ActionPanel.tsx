import { useEffect, useRef } from 'react'
import type { GameState, Phase, Player } from '../../net/protocol'
import { useGame, useMyMove } from '../../net/store'
import { CallVote } from '../closing/CallVote'
import { EncoreBar } from '../closing/EncoreBar'
import { useClockNews } from '../closing/useClockNews'
import { useDreamNews } from '../closing/useDreamNews'
import { useMoreBelow } from '../common/useMoreBelow'
import { useLegacyNews } from '../craze/useLegacyNews'
import { openDecisions } from '../logic/decisions'
import { mendingOf } from '../logic/mending'
import { useOpening } from '../opening/useOpening'
import { PauseQuestion } from '../pause/PauseQuestion'
import { STAGES } from '../table/stages'
import type { Moment } from '../table/stages/props'
import styles from './ActionPanel.module.css'
import { MissedNote } from './MissedNote'
import { MOVE_PANEL } from './movePanel'
import { PassedNote } from './PassedNote'
import { QuietNote } from './QuietNote'
import { useSettled } from './settled'
import { useAction } from './useAction'
import { useHere } from './useHere'
import { useKeepPlace } from './useKeepPlace'
import { Waiting } from './Waiting'

interface Props { state: GameState; me: Player; moving: boolean }

/** A turn that is somebody else's is watched, and a card may be a letter, or make way for a question about a month that could not be paid for. */
function momentOf(stage: Moment | Phase, mine: boolean, asked: boolean, { card }: GameState): Moment {
  if (stage === 'roll' || stage === 'choose') return mine ? stage : 'watch'
  if (stage !== 'card' && stage !== 'lobby' && stage !== 'over') return stage
  return asked && mine ? 'sleeping' : card?.from ? 'letter' : 'card'
}

/** Always answers "what do I do now?", whatever the moment. */
export function ActionPanel({ state, me, moving }: Props) {
  const ref = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(content)
  const { act, busy } = useAction()
  const mine = state.turnId === me.id
  const { buyer, carryOn } = useDreamNews(state, me, act)
  const { legacy, readLegacy } = useLegacyNews(state, me)
  const { started, readClock } = useClockNews(state)
  const opening = useOpening(state, me)
  const asked = useGame((game) => game.mine?.sleeping?.question)
  const { pause } = state
  const stage = pause?.on ? 'paused' : buyer ? 'dream' : started ? 'clock' : legacy ? 'legacy' : opening ? 'opening' : moving ? 'moving' : state.phase
  const Stage = STAGES[momentOf(stage, mine, Boolean(asked), state)]
  const key = `${state.turnNo}-${stage}-${state.card?.id ?? ''}`
  const readers: Partial<Record<Moment | Phase, () => void>> = { dream: carryOn, clock: readClock, legacy: readLegacy, opening: opening?.carryOn }
  const needed = useMyMove()
  const open = openDecisions(state, me).length
  const read = useSettled((settled) => settled.missed)
  const missed = <MissedNote state={state} me={me} /> // below a card, whose title and price must stay in view
  const casino = state.card?.casino
  const spun = casino?.last && `${casino.spins} ${casino.lesson ?? ''}`
  const news = asked?.outcome?.text ?? (state.card && mendingOf(state.card)?.outcome?.text) ?? state.card?.row?.outcome?.text ?? spun ?? state.card?.approach?.reveal?.kind ?? state.card?.approach?.check?.title ?? state.card?.publicity?.outcome?.text ?? state.card?.craze?.outcome?.text

  useEffect(() => { content.current?.scrollTo(0, 0) }, [key, news])

  // A move may come to somebody who is nowhere on the page, so bring keyboard users to it.
  useEffect(() => {
    if (needed && document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [key, needed, state.card?.taken, news, open, read, me.cash])
  useHere(Boolean(me.still))
  const notePlace = useKeepPlace(ref)

  return (
    <section ref={ref} id={MOVE_PANEL} className={styles.panel} tabIndex={-1} onFocus={notePlace} aria-label={pause?.on ? 'Paused' : needed ? 'Your move' : 'Current move'}>
      {me.still && !pause?.on && <QuietNote />}
      {pause && !pause.on && <PauseQuestion state={state} pause={pause} myId={me.id} />}
      {!pause?.on && <CallVote state={state} me={me} act={act} busy={busy} />}
      {!pause?.on && <EncoreBar state={state} me={me} act={act} busy={busy} />}
      <div ref={content} className={styles.content} data-more={more || undefined}>
        {stage !== 'card' && !buyer && !started && !legacy && missed}
        {(stage === 'roll' || stage === 'choose') && <PassedNote state={state} myId={me.id} />}
        <Stage
          state={state}
          me={me}
          act={act}
          busy={busy}
          waiting={needed}
          moment={key}
          onCarryOn={() => readers[stage]?.()}
          buyer={buyer ?? null}
          legacy={legacy ?? null}
          question={asked}
        />
        {stage === 'card' && missed}
      </div>
      {!moving && !pause?.on && !((buyer || started || legacy) && !needed) && <Waiting state={state} myId={me.id} />}
    </section>
  )
}
