import { money } from '../../net/money'
import type { Card, Mending } from '../../net/protocol'

export const mendingOf = ({ repair, car, tax }: Card): Mending | undefined => repair ?? car ?? tax

/** What was done about it: "You chose: mend the roof, for £40,000." */
export function choseWords({ answers, outcome }: Mending, who = 'You'): string {
  if (!outcome) return ''
  const said = answers[outcome.chosen]
  return `${who} chose: ${said ? said.charAt(0).toLowerCase() + said.slice(1) : 'to do nothing'}${outcome.paid ? `, for ${money(outcome.paid)}` : ''}.`
}

/** How a repair turned out. A car says nothing here, because putting it off looks harmless on the day. */
export function mendingNews({ repair }: Card): string | null {
  switch (repair?.outcome?.result) {
    case 'mended': return 'It is mended.'
    case 'wasted': return 'It is mended, but a smaller job would have done.'
    case 'worse': return 'It is run down now, and pays less until it is mended.'
    default: return null
  }
}
