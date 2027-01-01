import { ClockNews } from '../../closing/ClockNews'
import { DreamNews } from '../../closing/DreamNews'
import { LegacyNews } from '../../craze/LegacyNews'
import { formOf } from '../../logic/formOf'
import { SleepingStage } from '../../sleeping/SleepingStage'
import { WatchCard } from '../../turn/WatchCard'
export { Emblem } from '../emblems/Emblem'
// what lies on the cards of some slips
export { GroundsChoice } from '../../court/GroundsChoice'
export { SuitChoice } from '../../court/SuitChoice'
export { GiftChoice } from '../../gifts/GiftChoice'
export { StayChoice } from '../../residency/StayChoice'
export { PartnerChoice } from '../../romance/PartnerChoice'
import { FORMS } from '../forms'
import type { Dealt, StageProps } from './props'

/** A card in the form that suits it. Whoever looks on, and is asked nothing, gets a small one that says only what everybody may know. */
function CardMoment({ state, me, act, busy, moment }: StageProps) {
  const { card } = state
  if (!card) return null
  if (card.kind !== 'backing' && state.turnId !== me.id && (card.from || !state.waiting.includes(me.id))) return <WatchCard card={card} state={state} />
  const Form = FORMS[formOf(card, state)]
  return <Form key={moment} card={card} state={state} me={me} act={act} busy={busy} />
}

const SleepingMoment = ({ state, question, waiting, act, busy, moment }: StageProps) => question && state.card && (
  <SleepingStage key={moment} question={question} waiting={waiting} act={act} busy={busy} />
)
const DreamMoment = ({ state, me, buyer, busy, onCarryOn }: StageProps) => buyer && <DreamNews state={state} me={me} buyer={buyer} busy={busy} onCarryOn={onCarryOn} />
const ClockMoment = ({ state, me, onCarryOn }: StageProps) => <ClockNews state={state} me={me} onCarryOn={onCarryOn} />
const LegacyMoment = ({ me, legacy, onCarryOn }: StageProps) => legacy && <LegacyNews legacy={legacy} me={me} onCarryOn={onCarryOn} />

const CARDS = { card: CardMoment, letter: CardMoment, sleeping: SleepingMoment, dream: DreamMoment, clock: ClockMoment, legacy: LegacyMoment }

/** Everything that is dealt, with its pictures. It is a download of its own: see `dealt.tsx`. */
export function Cards({ dealt, ...props }: StageProps & { dealt: Dealt }) {
  const Shown = CARDS[dealt]
  return <Shown {...props} />
}
