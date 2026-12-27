import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { InsuranceNews } from '../insurance/InsuranceNews'
import { InvestorNews } from '../investor/InvestorNews'
import { creditNews } from '../logic/credit'
import { diceChoices } from '../logic/dice'
import { repayHint, rollHint } from '../logic/hints'
import { pensionHint } from '../logic/pension'
import { coverOf } from '../logic/insurance'
import { canFix } from '../logic/rates'
import { plural } from '../logic/words'
import { RateNews } from '../rates/RateNews'
import { HotelNews } from '../residency/HotelNews'
import { useLayout } from '../useLayout'
import { FameNews } from '../fame/FameNews'
import { PartnerNews } from '../romance/PartnerNews'
import { EscapeNote } from './EscapeNote'
import { Stage } from './Stage'
import type { ActionSender } from './useAction'

interface Props extends ActionSender { me: Player; state: GameState }

export function RollStage({ me, state, act, busy }: Props) {
  const choices = diceChoices(me)
  const boosted = me.boostTurns > 0
  const justEscaped = me.escapedTurn === state.turnNo
  const credit = me.ring === 'inner' && creditNews(me, state)
  const repay = repayHint(me)
  const pension = pensionHint(me)
  // Something that lapses when they roll takes the place of advice that will still be there next turn.
  const deciding = Boolean(me.partner?.status === 'seeing' || coverOf(me).quote || me.residency || (state.rates && canFix(state.rates, me)))
  const wide = useLayout() === 'laptop' // where the money panel has a button for it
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
      {justEscaped && <EscapeNote me={me} />}
      {!deciding && <p className={text.body}>{rollHint(me, state)}</p>}
      <FameNews state={state} me={me} />
      <PartnerNews state={state} me={me} act={act} busy={busy} />
      <HotelNews state={state} me={me} act={act} busy={busy} />
      <InsuranceNews state={state} me={me} act={act} busy={busy} />
      <RateNews state={state} me={me} />
      {credit && <p className={text.quiet}>{credit}</p>}
      {!deciding && repay && <p className={text.quiet}>{repay}</p>}
      {!deciding && pension && <p className={text.quiet}>{pension}</p>}
      {!wide && <InvestorNews state={state} me={me} />}
      {boosted && (
        <p className={text.note}>
          Choose how many dice to roll. Extra dice for {plural(me.boostTurns, 'more turn')}.
        </p>
      )}
    </Stage>
  )
}
