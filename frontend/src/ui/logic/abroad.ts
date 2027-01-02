import { money } from '../../net/money'
import type { Abroad } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { plural } from './words'

const YEAR = 4 // paydays, as taxYear in gains.go

const livesHere = (owed: number) => `count as living there again${owed > 0 ? `, and owe ${money(owed)} in tax` : ''}`

/** What saying yes to Britain would do to the days that are left. In a hotel, each payday uses as many again. */
export function daysLine(abroad: Abroad, more: number, stays = false): string {
  const { days, limit, due, thisYear = 0 } = abroad
  if (days + more > limit) return `This is in Britain, and one visit too many. You would ${livesHere(Math.max(due, thisYear))}.`
  return `This is in Britain, so it uses ${more} of the ${limit - days} days you have left there this year${stays ? `, and ${more} more at each payday you stay. ${stayLine(abroad, more, days + more)}` : '.'}`
}

/** How long somebody may live in a hotel in Britain. Mirrors monthAbroad in abroad.go: a new year starts from no days. */
export function stayLine({ days: now, limit, left, year, due, thisYear = 0 }: Abroad, each: number, days = now): string {
  let paydays = 0
  for (let next = year; paydays < YEAR; paydays++, next = next === 1 ? YEAR : next - 1) {
    days = (next === 1 ? 0 : days) + each
    if (days > limit) break
  }
  const owed = Math.max(left > paydays + 1 ? due : 0, year > paydays + 1 ? thisYear : 0)
  return `Check out before ${paydays === 0 ? 'your next payday' : `you have had ${plural(paydays + 1, 'more payday')}`}, or you ${livesHere(owed)}.`
}

export const abroadFacts = ({ days, limit, left, due, year }: Abroad): Fact[] => [
  { label: 'Days in Britain this year', value: `${days} of ${limit}` },
  { label: 'Until the days start again from none', value: plural(year, 'payday') },
  { label: 'Until you may come home owing nothing', value: left > 0 ? plural(left, 'payday') : 'Now' },
  ...(due > 0 ? [{ label: 'To pay if you come home today', value: money(due), strong: true }] : []),
]
