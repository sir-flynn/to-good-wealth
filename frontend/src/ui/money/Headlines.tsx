import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { balanceSheet } from '../logic/balanceSheet'
import { HeadlineProgress } from './HeadlineProgress'
import styles from './Headlines.module.css'
import { Runway } from './Runway'

/** Many people take it for the score, and it is not. */
const NET_WORTH = 'What you own minus what you owe: what would be left if you sold everything and cleared every debt. It does not get you out of The Grind, and it earns no points. What your things pay you does both.'

interface FigureProps { label: string; value: number; explain?: string }

const Figure = ({ label, value, explain }: FigureProps) => (
  <div>
    <p className={styles.label}>{label}{explain && <Explain about={label}>{explain}</Explain>}</p>
    <p className={`${text.figure} ${styles.figure}`}>{money(value)}</p>
  </div>
)

interface Props { state: GameState; me: Player; onShowDream: () => void }

/** The figures that matter most, and how far there is to go. In The Good Life what each payday brings comes first, since that is what counts. */
export function Headlines({ state, me, onShowDream }: Props) {
  const inGrind = me.ring === 'inner'
  const worth = <Figure label="Net worth" value={balanceSheet(state, me).netWorth} explain={NET_WORTH} />
  const payday = (
    <Figure
      label="Left each payday"
      value={me.finances.cashflow}
      explain={inGrind ? 'Income minus expenses, and minus anything that goes into your pension. You get it each time you land on or pass a payday.' : 'You get it each time you land on or pass a payday.'}
    />
  )
  return (
    <>
      <div className={styles.headlines}>
        {inGrind ? worth : payday}
        <Figure label="Cash" value={me.cash} />
        {inGrind ? payday : worth}
        <HeadlineProgress state={state} me={me} onShowDream={onShowDream} />
      </div>
      <Runway state={state} me={me} />
    </>
  )
}
