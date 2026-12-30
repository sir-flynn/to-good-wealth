import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { CarNote } from '../affairs/CarNote'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { CallTime } from '../closing/CallTime'
import { CourtNews } from '../court/CourtNews'
import { DreamLifeNews } from '../dream/DreamLifeNews'
import { FameNews } from '../fame/FameNews'
import { FlyButton } from '../hobby/FlyButton'
import { HobbyNote } from '../hobby/HobbyNote'
import { InsuranceNews } from '../insurance/InsuranceNews'
import { EndingNews } from '../investor/EndingNews'
import { InvestorNews } from '../investor/InvestorNews'
import { crazeHint } from '../logic/craze'
import { creditNews } from '../logic/credit'
import { dearNews } from '../logic/dearHindsight'
import { caseToAnswer, openDecisions } from '../logic/decisions'
import { diceChoices, EXTRA_DICE } from '../logic/dice'
import { repayHint, rollHint } from '../logic/hints'
import { marketHint } from '../logic/investing'
import { loanHint } from '../logic/loanHint'
import { pensionHint } from '../logic/pension'
import { RateNews } from '../rates/RateNews'
import { HotelNews } from '../residency/HotelNews'
import { PartnerNews } from '../romance/PartnerNews'
import { SleepingNews } from '../sleeping/SleepingNews'
import { HiddenAsked } from '../tax/HiddenAsked'
import { MinistryNews } from '../tax/MinistryNews'
import { TaxLine } from '../tax/TaxLine'
import { TurnoverLine } from '../vat/TurnoverLine'
import { VATNews } from '../vat/VATNews'
import { useLayout } from '../useLayout'
import { useWorldNews } from '../world/useWorldNews'
import { WorldNews } from '../world/WorldNews'
import { Decisions } from './Decisions'
import { EscapeNote } from './EscapeNote'
import { Stage } from './Stage'
import type { ActionSender } from './useAction'
import { useCrowded } from './useCrowded'
import { useOncePerGame } from './useOncePerGame'

interface Props extends ActionSender { me: Player; state: GameState }

export function RollStage({ me, state, act, busy }: Props) {
  const choices = diceChoices(me)
  const boosted = me.boostTurns > 0
  const justEscaped = me.escapedTurn === state.turnNo
  const credit = me.ring === 'inner' && creditNews(me, state)
  const borrowed = dearNews(state, me)
  const repay = repayHint(me)
  const famous = crazeHint(me)
  const pension = pensionHint(me)
  // Something to settle takes the place of advice that will still be there next turn.
  const deciding = openDecisions(state, me).length > 0
  const sued = Boolean(caseToAnswer(state, me)) // the server waits for an answer before the dice
  const loans = loanHint(me, state)
  // Told once, in place of advice that comes round again.
  const introduce = useOncePerGame('tgw-loan-hint', !deciding && loans !== null, state)
  const market = me.ring === 'inner' ? marketHint(state, me) : null
  const introduceMarket = useOncePerGame('tgw-market-hint', !deciding && !introduce && market !== null, state)
  const introducing = introduce || introduceMarket
  const headline = useWorldNews(state, me)
  const news = headline && <WorldNews state={state} me={me} world={headline} />
  const ended = headline && headline.phase === 'over' // when what comes next matters more
  const crowded = useCrowded(state, me)
  const inPanel = useLayout() === 'laptop' && !crowded // where the money panel has a button for it
  return (
    <Stage
      title={justEscaped ? 'Welcome to The Good Life' : 'Your turn'}
      actions={
        <ButtonRow note={sued && 'Answer the case first. Then you can roll.'}>
          {choices.map((dice, i) => (
            <Button key={dice} primary={i === 0 && !sued} cue="dice-shake" disabled={busy} aria-disabled={sued || undefined} onClick={() => act({ type: 'roll', dice })}>
              {boosted ? `Roll ${dice}` : dice === 1 ? 'Roll the die' : 'Roll the dice'}
            </Button>
          ))}
          <FlyButton state={state} me={me} act={act} busy={busy} closed={sued} />
        </ButtonRow>
      }
    >
      {borrowed && <p className={text.quiet}>{borrowed}</p>}
      {me.hobbyNews && <p className={text.body}>{me.hobbyNews}</p>}
      <DreamLifeNews me={me} />
      <Decisions state={state} me={me} act={act} busy={busy} />
      <HiddenAsked act={act} busy={busy} />
      <SleepingNews act={act} busy={busy} />
      {justEscaped && <EscapeNote me={me} />}
      <MinistryNews me={me} />
      <VATNews me={me} />
      <CourtNews state={state} me={me} />
      <EndingNews state={state} me={me} />
      {boosted && <p className={text.note}>{EXTRA_DICE} Choose how many to roll.</p>}
      <FameNews state={state} me={me} />
      {!ended && news}
      <RateNews state={state} me={me} />
      {famous && <p className={text.note}>{famous}</p>}
      {!deciding && !famous && !borrowed && (hasDream(me) || !headline) && <p className={text.body}>{rollHint(me, state)}</p>}
      {ended && news}
      <PartnerNews state={state} me={me} />
      <HotelNews state={state} me={me} />
      <InsuranceNews state={state} me={me} />
      {credit && <p className={text.quiet}>{credit}</p>}
      {!deciding && !introducing && repay && <p className={text.quiet}>{repay}</p>}
      {introducing && <p className={text.quiet}>{introduce ? loans : market}</p>}
      {!deciding && !introducing && pension && <p className={text.quiet}>{pension}</p>}
      {!inPanel && <CarNote state={state} me={me} />}
      {!inPanel && <HobbyNote me={me} />}
      {!inPanel && <TaxLine me={me} />}
      {!inPanel && <TurnoverLine me={me} />}
      {!inPanel && <InvestorNews state={state} me={me} />}
      <CallTime state={state} me={me} act={act} busy={busy} />
    </Stage>
  )
}
