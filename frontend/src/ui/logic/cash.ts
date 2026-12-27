import { money } from '../../net/money'
import type { CashMove } from '../../net/protocol'
import { listOf } from './words'

const SOURCES = { cover: (amount: string) => `${amount} of cover`, loan: (amount: string) => `a ${amount} loan` }

/** The latest change to a player's cash. A cost comes with whatever was found to meet it, so that the sum is what their cash really did. */
export function latestChange(moves: CashMove[] = []): Pick<CashMove, 'change' | 'why'> | undefined {
  const last = moves.at(-1)
  if (!last) return undefined
  const found = moves.slice(moves.findLastIndex(({ toward }, i) => !toward && i < moves.length - 1) + 1, -1)
  if (found.length === 0) return last
  const sources = found.map(({ change, toward }) => SOURCES[toward!](money(change)))
  return { change: found.reduce((sum, { change }) => sum + change, last.change), why: `${last.why}, after ${listOf(sources)}` }
}
