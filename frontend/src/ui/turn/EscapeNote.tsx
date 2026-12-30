import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { creditWorth } from '../logic/credit'
import { PensionResult } from '../pension/PensionResult'
import { ArrivalNote } from '../relying/ArrivalNote'
import { ArrivalSummary } from '../works/ArrivalSummary'

/** Marks the one turn on which a player leaves The Grind, and what has changed for them. */
export function EscapeNote({ state, me }: { state: GameState; me: Player }) {
  const worth = creditWorth(me)
  return (
    <>
      <p className={text.note}>You are out of The Grind{me.carried ? ', and what you built came with you' : ''}.</p>
      {!me.carried && (
        <p className={text.body}>
          Every payday now pays you {money(me.outerIncome)}, and the first is already in your cash. Your old loans and monthly
          expenses are gone.
        </p>
      )}
      <ArrivalSummary state={state} me={me} />
      {worth && <p className={text.quiet}>{worth} There are no loans out here, so you can stop thinking about it.</p>}
      <ArrivalNote me={me} />
      <PensionResult me={me} />
    </>
  )
}
