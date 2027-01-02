import { money } from '../../net/money'
import type { DinnerReply, DinnerTable, GameAction } from '../../net/protocol'
import type { DinnerStage } from '../../scene/skyDinner/evening'
import type { Answer } from '../table/Answers'

/** What an evening came to, in a few words, or nothing if it came to nothing. */
export function sumsOf({ cash = 0, name = 0 }: Pick<DinnerReply, 'cash' | 'name'>): string {
  return [
    cash !== 0 && `You ${cash > 0 ? 'gain' : 'pay'} ${money(Math.abs(cash))}.`,
    name !== 0 && `Your reputation goes ${name > 0 ? 'up' : 'down'} by ${Math.abs(name)}.`,
  ].filter(Boolean).join(' ')
}

/** The three seats, all alike, as none of them is the right one. What is certain to be paid stands on its button. */
export const seatsOf = ({ seats }: DinnerTable, cash: number, act: (action: GameAction) => void): Answer[] => seats.map(({ label, cost = 0 }, option) => ({
  label, price: cost ? money(cost) : undefined, shut: cost > Math.max(0, cash), cue: 'ui-confirm', onPress: () => act({ type: 'answerDinner', option }),
}))

/** What they lack for the bill, which only whoever pays it needs. */
export function shortOf({ seats }: DinnerTable, cash: number): string | null {
  const least = Math.max(0, ...seats.map(({ cost = 0 }) => cost))
  return least > cash ? `To see to the bill you need ${money(least - cash)} more in cash.` : null
}

export const saidOnTheWay = (stage: DinnerStage | null): string => (stage === 'home' ? 'Flying home to your game' : stage === 'table' || stage === 'after' ? 'At the table' : 'Going up')
