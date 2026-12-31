import { useEffect, useRef } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { useGame, useMyMove } from '../../net/store'
import { CardStage } from '../card/CardStage'
import { CallVote } from '../closing/CallVote'
import { ClockNews } from '../closing/ClockNews'
import { DreamNews } from '../closing/DreamNews'
import { EncoreBar } from '../closing/EncoreBar'
import { useClockNews } from '../closing/useClockNews'
import { useDreamNews } from '../closing/useDreamNews'
import { useMoreBelow } from '../common/useMoreBelow'
import { LegacyNews } from '../craze/LegacyNews'
import { useLegacyNews } from '../craze/useLegacyNews'
import { FromNowOn } from '../dream/FromNowOn'
import { LetterStage } from '../letter/LetterStage'
import { openDecisions } from '../logic/decisions'
import { mendingOf } from '../logic/mending'
import { OpeningStage } from '../opening/OpeningStage'
import { useOpening } from '../opening/useOpening'
import { Paused } from '../pause/Paused'
import { PauseQuestion } from '../pause/PauseQuestion'
import styles from './ActionPanel.module.css'
import { SleepingStage } from '../sleeping/SleepingStage'
import { ChooseStage } from './ChooseStage'
import { MissedNote } from './MissedNote'
import { MOVE_PANEL } from './movePanel'
import { MovingStage } from './MovingStage'
import { PassedNote } from './PassedNote'
import { QuietNote } from './QuietNote'
import { RollStage } from './RollStage'
import { useSettled } from './settled'
import { useAction } from './useAction'
import { useHere } from './useHere'
import { useKeepPlace } from './useKeepPlace'
import { Waiting } from './Waiting'
import { WatchStage } from './WatchStage'

interface Props { state: GameState; me: Player; moving: boolean }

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
  const { pause } = state
  const stage = pause?.on ? 'paused' : buyer ? 'dream' : started ? 'clock' : legacy ? 'legacy' : opening ? 'opening' : moving ? 'moving' : state.phase
  const key = `${state.turnNo}-${stage}-${state.card?.id ?? ''}`
  const needed = useMyMove()
  const asked = useGame((game) => game.mine?.sleeping?.question)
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
        {stage === 'paused' && pause && <Paused state={state} pause={pause} myId={me.id} />}
        {stage !== 'card' && !buyer && !started && !legacy && missed}
        {stage === 'dream' && buyer === me && <FromNowOn state={state} me={me} />}
        {stage === 'dream' && buyer && <DreamNews state={state} me={me} buyer={buyer} busy={busy} onCarryOn={carryOn} />}
        {stage === 'clock' && <ClockNews state={state} me={me} onCarryOn={readClock} />}
        {stage === 'legacy' && legacy && <LegacyNews legacy={legacy} me={me} onCarryOn={readLegacy} />}
        {stage === 'opening' && opening && <OpeningStage state={state} me={me} onCarryOn={opening.carryOn} />}
        {stage === 'moving' && state.lastRoll && <MovingStage key={state.lastRoll.seq} state={state} roll={state.lastRoll} myId={me.id} />}
        {(stage === 'roll' || stage === 'choose') && <PassedNote state={state} myId={me.id} />}
        {stage === 'roll' && mine && <RollStage key={key} me={me} state={state} act={act} busy={busy} />}
        {stage === 'choose' && mine && <ChooseStage state={state} myId={me.id} act={act} busy={busy} />}
        {(stage === 'roll' || stage === 'choose') && !mine && <WatchStage state={state} me={me} />}
        {stage === 'card' && state.card && (asked && mine ? <SleepingStage key={key} question={asked} card={state.card} waiting={needed} act={act} busy={busy} /> : state.card.from ? <LetterStage key={key} card={state.card} state={state} me={me} act={act} busy={busy} /> : <CardStage key={key} card={state.card} state={state} me={me} act={act} busy={busy} />)}
        {stage === 'card' && missed}
      </div>
      {!moving && !pause?.on && !((buyer || started || legacy) && !needed) && <Waiting state={state} myId={me.id} />}
    </section>
  )
}
