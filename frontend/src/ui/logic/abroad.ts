import { money } from '../../net/money'
import type { Abroad } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { plural } from './words'

/** What saying yes to Britain would do to the days that are left. */
export function daysLine({ days, limit, due }: Abroad, more: number): string {
  if (days + more <= limit) return `This is in Britain, so it uses ${more} of the ${limit - days} days you have left there this year.`
  return `This is in Britain, and one visit too many. You would count as living there again${due > 0 ? `, and owe ${money(due)} in tax` : ''}.`
}

export const abroadFacts = ({ days, limit, left, due }: Abroad): Fact[] => [
  { label: 'Days in Britain this year', value: `${days} of ${limit}` },
  { label: 'Until you may come home owing nothing', value: left > 0 ? plural(left, 'payday') : 'Now' },
  ...(due > 0 ? [{ label: 'To pay if you come home today', value: money(due), strong: true }] : []),
]
