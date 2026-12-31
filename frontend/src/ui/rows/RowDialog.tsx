import type { GameState } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { rowClock, rowResult } from '../logic/rows'
import { Pennant } from './Pennant'
import styles from './RowDialog.module.css'

const RULES = [
  'Everybody in The Good Life is asked once, after their second payday out there, unless somebody is within 15 points of the flag. Saying no costs nothing.',
  'It pays on signing and at each payday, until the papers speak. They wait until somebody has held it for 3 paydays, so whoever signs late is paid less for the same trouble.',
  'From the round after, whoever signed has a notice to answer. Neither card costs you your turn.',
  'Three rounds after the first notices comes the news, which is the same for everybody. Then the contract is over.',
  'What it costs comes off your next four paydays, never below nought. It moves money and never points.',
  'When the last lap is called, all of it is settled there and then. Whoever has not answered a notice pays nothing.',
]

/** The contract that is open or the trouble that came of it: what the papers say, who signed, what they answered and what it has cost them. */
export function RowDialog({ state, onClose }: { state: GameState; onClose: () => void }) {
  const { row, players } = state
  if (!row) return null
  const signed = row.lines.flatMap((line) => {
    const player = players.find(({ id }) => id === line.playerId)
    return player ? [{ ...line, name: player.name, came: rowResult(state, player.id) }] : []
  })
  return (
    <Dialog title={row.title} onClose={onClose}>
      <Section title={rowClock(row)}>
        <p className={styles.papers}><Pennant country={row.here} size={40} /><span className={text.body}>{row.body}</span></p>
        {row.phase === 'over' && row.came !== undefined && <p className={text.quiet}>Every country does this sometimes. Britain does too, and calls it something longer.</p>}
      </Section>
      <Section title="Who signed">
        {signed.length === 0 && <p className={text.quiet}>Nobody, so far.</p>}
        {signed.map(({ playerId, name, answer, came }) => (
          <div key={playerId}>
            <p className={text.body}><strong>{name}</strong>{answer && `. Their answer: “${answer}”.`}</p>
            {came && <p className={text.quiet}>{name} was told: “{came}”</p>}
          </div>
        ))}
      </Section>
      <Section title="How it goes">{RULES.map((rule) => <p key={rule} className={text.body}>{rule}</p>)}</Section>
    </Dialog>
  )
}
