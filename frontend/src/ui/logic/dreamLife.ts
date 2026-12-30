import { money } from '../../net/money'
import type { DreamLife, DreamSoon } from '../../net/protocol'
import { plural } from './words'

/** When something is still to come, and how often: "in 2 paydays", "at your next payday", "2 left". What only waits until it is needed says nothing. */
export function soonWords({ in: days = 0, left = 0 }: DreamSoon): string {
  const when = days === 1 ? 'at your next payday' : days > 1 ? `in ${days} paydays` : ''
  return [when, left > 0 ? `${left} left` : ''].filter(Boolean).join(', ')
}

/** What it has come to so far, both ways. Only a dream that has done something is added up. */
export function dreamSum({ money: brought = 0, points = 0 }: DreamLife): string | null {
  const cash = brought > 0 ? `brought in or saved you ${money(brought)}` : brought < 0 ? `cost you ${money(-brought)}` : ''
  const name = points ? `${points > 0 ? 'added' : 'taken'} ${plural(Math.abs(points), 'point')} ${points > 0 ? 'to' : 'off'} your reputation` : ''
  const parts = [cash, name].filter(Boolean)
  return parts.length ? `So far it has ${parts.join(', and ')}.` : null
}

/** What one thing did: "+£66,000", "+1 reputation" */
export function deedGain({ money: brought = 0, points = 0 }: { money?: number; points?: number }): string {
  const sign = (n: number) => (n > 0 ? '+' : '')
  return [brought ? `${sign(brought)}${money(brought)}` : '', points ? `${sign(points)}${points} reputation` : ''].filter(Boolean).join(', ')
}
