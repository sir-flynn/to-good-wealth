import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { FameNews } from '../fame/FameNews'
import { InsuranceNews } from '../insurance/InsuranceNews'
import { InvestorNews } from '../investor/InvestorNews'
import { creditNews } from '../logic/credit'
import { isCrowded, openDecisions } from '../logic/decisions'
import { diceChoices } from '../logic/dice'
import { repayHint, rollHint } from '../logic/hints'
import { loanHint } from '../logic/loanHint'
import { pensionHint } from '../logic/pension'
import { plural } from '../logic/words'
import { RateNews } from '../rates/RateNews'
import { HotelNews } from '../residency/HotelNews'
import { PartnerNews } from '../romance/PartnerNews'
import { useLayout } from '../useLayout'
import { Decisions } from './Decisions'
import { EscapeNote } from './EscapeNote'
import { Stage } from './Stage'
import type { ActionSender } from './useAction'
import { useOncePerGame } from './useOncePerGame'

interface Props extends ActionSender { me: Player; state: GameState }

export function RollStage({ me, state, act, busy }: Props) {
  const choices = diceChoices(me)
  const boosted = me.boostTurns > 0
  const justEscaped = me.escapedTurn === state.turnNo
  const credit = me.ring === 'inner' && creditNews(me, state)
  const repay = repayHint(me)
  const pension = pensionHint(me)
  // Something to settle takes the place of advice that will still be there next turn.
  const deciding = openDecisions(state, me).length > 0
  const loans = loanHint(me, state)
  // Told once, in place of advice that comes round again.
  const introduce = useOncePerGame('tgw-loan-hint', !deciding && !repay && loans !== null, state)
  const inPanel = useLayout() === 'laptop' && !isCrowded(state, me) // where the money panel has a button for it
  return (
    <Stage
      title={justEscaped ? 'Welcome to The Good Life' : 'Your turn'}
      actions={
        <ButtonRow>
          {choices.map((dice, i) => (
            <Button key={dice} primary={i === 0} cue="dice-shake" disabled={busy} onClick={() => act({ type: 'roll', dice })}>
              {boosted ? `Roll ${dice}` : dice === 1 ? 'Roll the die' : 'Roll the dice'}
            </Button>
          ))}
        </ButtonRow>
      }
    >
      <Decisions state={state} me={me} act={act} busy={busy} />
      {justEscaped && <EscapeNote me={me} />}
      {!deciding && <p className={text.body}>{rollHint(me, state)}</p>}
      <FameNews state={state} me={me} />
      <PartnerNews state={state} me={me} />
      <HotelNews state={state} me={me} />
      <InsuranceNews state={state} me={me} />
      <RateNews state={state} me={me} />
      {credit && <p className={text.quiet}>{credit}</p>}
      {!deciding && repay && <p className={text.quiet}>{repay}</p>}
      {introduce && <p className={text.quiet}>{loans}</p>}
      {!deciding && !introduce && pension && <p className={text.quiet}>{pension}</p>}
      {!inPanel && <InvestorNews state={state} me={me} />}
      {boosted && (
        <p className={text.note}>
          Choose how many dice to roll. Extra dice for {plural(me.boostTurns, 'more turn')}.
        </p>
      )}
    </Stage>
  )
}
