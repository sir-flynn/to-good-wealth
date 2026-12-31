import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { CarNote } from '../affairs/CarNote'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { CallTime } from '../closing/CallTime'
import { FlyButton } from '../hobby/FlyButton'
import { HobbyNote } from '../hobby/HobbyNote'
import { InvestorNews } from '../investor/InvestorNews'
import { caseToAnswer, openDecisions } from '../logic/decisions'
import { diceChoices, EXTRA_DICE } from '../logic/dice'
import { BuildLine } from '../landmarks/BuildLine'
import { repayHint, rollHint } from '../logic/hints'
import { marketHint } from '../logic/investing'
import { loanHint } from '../logic/loanHint'
import { pensionHint } from '../logic/pension'
import { LastBuys } from '../race/LastBuys'
import { SecondTurn } from '../race/SecondTurn'
import { HonourNews } from '../honours/HonourNews'
import { SleepingNews } from '../sleeping/SleepingNews'
import { HiddenAsked } from '../tax/HiddenAsked'
import { HiddenLine } from '../tax/HiddenLine'
import { MinistryNews } from '../tax/MinistryNews'
import { TaxLine } from '../tax/TaxLine'
import { TurnoverLine } from '../vat/TurnoverLine'
import { VATNews } from '../vat/VATNews'
import { useLayout } from '../useLayout'
import { Decisions } from './Decisions'
import { EscapeNote } from './EscapeNote'
import { Stage } from './Stage'
import { NEWS_SHOWN, TurnNews } from './TurnNews'
import type { ActionSender } from './useAction'
import { useCrowded } from './useCrowded'
import { useOncePerGame } from './useOncePerGame'
import { useTurnNews } from './useTurnNews'

interface Props extends ActionSender { me: Player; state: GameState }

export function RollStage({ me, state, act, busy }: Props) {
  const choices = diceChoices(me)
  const boosted = me.boostTurns > 0
  const justEscaped = me.escapedTurn === state.turnNo
  const repay = repayHint(me)
  const pension = pensionHint(me)
  // Something to settle takes the place of advice that will still be there next turn.
  const deciding = openDecisions(state, me).length > 0
  const sued = Boolean(caseToAnswer(state, me)) // the server waits for an answer before the dice
  const news = useTurnNews(state, me)
  const letters = [me.ministry?.news ?? me.taxes?.news, me.vat?.news].filter(Boolean).length
  const room = Math.max(1, news.filter(({ once }) => once).length, NEWS_SHOWN - letters - (deciding ? 1 : 0))
  const seen = new Set(news.slice(0, room).map(({ key }) => key))
  const advising = !deciding && news.length < room // advice can wait for a turn with less to read
  const loans = loanHint(me, state)
  // Told once, in place of advice that comes round again.
  const introduce = useOncePerGame('tgw-loan-hint', advising && loans !== null, state)
  const market = me.ring === 'inner' ? marketHint(state, me) : null
  const introduceMarket = useOncePerGame('tgw-market-hint', advising && !introduce && market !== null, state)
  const introducing = introduce || introduceMarket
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
      <SecondTurn state={state} myId={me.id} />
      <LastBuys state={state} me={me} />
      <Decisions state={state} me={me} act={act} busy={busy} />
      <BuildLine state={state} me={me} />
      <HiddenAsked act={act} busy={busy} />
      <HonourNews state={state} act={act} busy={busy} />
      <SleepingNews act={act} busy={busy} />
      {justEscaped && <EscapeNote me={me} />}
      <MinistryNews me={me} />
      <VATNews me={me} />
      {boosted && <p className={text.note}>{EXTRA_DICE} Choose how many to roll.</p>}
      <TurnNews news={news} room={room} />
      {!deciding && !seen.has('famous') && !seen.has('borrowed') && (hasDream(me) || !seen.has('world')) && <p className={text.body}>{rollHint(me, state)}</p>}
      {advising && !introducing && repay && <p className={text.quiet}>{repay}</p>}
      {introducing && <p className={text.quiet}>{introduce ? loans : market}</p>}
      {advising && !introducing && pension && <p className={text.quiet}>{pension}</p>}
      {!inPanel && <CarNote state={state} me={me} />}
      {!inPanel && <HobbyNote me={me} />}
      {!inPanel && <TaxLine me={me} />}
      {!inPanel && <TurnoverLine me={me} />}
      {!inPanel && <HiddenLine />}
      {!inPanel && <InvestorNews state={state} me={me} />}
      <CallTime state={state} me={me} act={act} busy={busy} />
    </Stage>
  )
}
