import { money } from '../../net/money'
import type { Customers, LateVAT, VAT } from '../../net/protocol'
import { plural } from './words'

export const VAT_EXPLAINED = 'VAT goes by turnover: everything customers pay you, before any costs. All your businesses count together, because it is the person who registers. For simplicity, only businesses count here.'

/** Who buys from a business, and so who VAT would fall on. */
export const CUSTOMERS: Record<Customers, { name: string; means: string }> = {
  public: { name: 'The public', means: 'They cannot claim VAT back, so it comes out of what you keep, or out of their patience.' },
  business: { name: 'Other businesses', means: 'They claim VAT back, so it costs you almost nothing.' },
  zero: { name: 'The public, at a zero rate', means: 'What they buy is taxed at nothing, so VAT costs you nothing. It still counts towards the line.' },
}

export const owedVAT = ({ owed, penalty }: LateVAT) => owed + penalty

/** Where somebody stands with VAT, in a few words. */
export function vatStanding({ turnover, line, registered, small = 0, split, late }: VAT): string {
  if (registered) return 'You are registered for VAT.'
  if (late) return 'You have yet to register for VAT.'
  if (split) return 'On paper, it is two businesses. The VAT in the till does not count towards leaving The Grind.'
  if (turnover > line) return 'Over the line. The Ministry will ask you to register.'
  if (small > 0) return `Staying small, for ${plural(small, 'more payday', 'more paydays')}.`
  return `${money(line - turnover)} below the line for VAT.`
}
