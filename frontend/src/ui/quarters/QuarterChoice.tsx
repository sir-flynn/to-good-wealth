import type { Card, GameState, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import styles from '../haggling/Haggling.module.css'
import { monthlyGain } from '../logic/cardMoney'
import { quarterName, standsWords } from '../logic/quarters'
import type { ActionSender } from '../turn/useAction'

/** Whether buying it means saying where it is to stand. */
export const choosesQuarter = ({ quarters = [] }: Card, state: GameState): boolean => quarters.length === 2 && Boolean(state.quarters?.length)

/** Buys a big deal for one of the two quarters it could stand in, each with what that would do. */
export function QuarterChoice({ card, state, me, act, busy }: ActionSender & { card: Card; state: GameState; me: Player }) {
  const pays = monthlyGain(card, me)
  return (
    <div className={styles.both}>
      {card.quarters?.map((quarter, i) => (
        <AnswerButton
          key={quarter} short={0} busy={busy}
          label={`Buy it, in ${quarterName(state, quarter)}`}
          detail={standsWords(state, me, quarter, pays, state.race?.worth.quarter ?? 0)}
          onClick={() => act({ type: 'buy', option: i === 0 ? 0 : 1 })}
        />
      ))}
    </div>
  )
}
