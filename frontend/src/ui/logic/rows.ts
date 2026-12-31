import { money } from '../../net/money'
import type { GameState, Player, Row, RowAnswer, RowBill, RowCard } from '../../net/protocol'
import { plural } from './words'

/** Short enough for a line that is always in view. */
export function rowClock({ phase, left, came }: Row): string {
  if (phase === 'open') return 'On offer'
  if (phase === 'papers') return left === 1 ? 'News next round' : `News in ${plural(left, 'round')}`
  return came === undefined ? 'Over' : came ? 'It happened' : 'It came to nothing'
}

/** What an answer brings or costs, in one line. It says the same whatever the sign was, because nobody but its reader can judge that. */
export function answerPrice({ now, each, if: more }: RowAnswer): string {
  if (now < 0) return `${money(-now)} today, and ${money(each ?? 0)} each payday`
  if (now > 0) return more > 0 ? `${money(now)}, and ${money(more)} more if it happens` : `${money(now)} for certain`
  return more > 0 ? `${money(more)} if it happens` : 'Nothing changes'
}

/** What the next paydays still have to pay. */
export function billWords({ dues }: RowBill): string {
  const [next = 0] = dues
  if (dues.length === 1) return `Still to pay: ${money(next)} at the next payday`
  if (dues.every((due) => due === next)) return `Still to pay: ${money(next)} at each of the next ${dues.length} paydays`
  return `Still to pay: ${money(dues.reduce((sum, due) => sum + due, 0))} over ${dues.length} paydays, ${money(next)} at the next`
}

/** What a contract brings its owner for now, which is nothing more once the papers have spoken. */
export const contractWords = ({ contract }: Player, row?: Row | null): string | null =>
  contract ? (row?.phase === 'open' ? `+${money(contract.each)} a payday` : 'pays nothing more') : null

/** Whose card it is, for everybody else. */
export const whoseRow = ({ step }: RowCard, name: string, row?: Row | null) =>
  step === 'notice' ? `${name} has a notice from ${row?.here ?? 'abroad'}.` : `${name} has been offered a contract.`

/** What was answered: "You chose: carry on as you are." */
export function rowChoice({ answers, outcome }: RowCard, who = 'You'): string {
  const label = answers[outcome?.chosen ?? -1]?.label
  return label ? `${who} chose: ${label.charAt(0).toLowerCase()}${label.slice(1)}.` : `${who} did not answer.`
}

/** What came of it for one player, in what they are told and what it cost. */
export function rowResult({ row }: GameState, id: string): string | null {
  const line = row?.phase === 'over' ? row.lines.find(({ playerId }) => playerId === id) : undefined
  return line?.text ? `${line.text} ${line.cost > 0 ? `It cost ${money(line.cost)} in all.` : 'It cost nothing.'}` : null
}
