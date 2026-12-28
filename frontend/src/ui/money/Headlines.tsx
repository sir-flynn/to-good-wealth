import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { balanceSheet } from '../logic/balanceSheet'
import { HeadlineProgress } from './HeadlineProgress'
import styles from './Headlines.module.css'
import { Runway } from './Runway'

interface FigureProps { label: string; value: number; explain?: string }

const Figure = ({ label, value, explain }: FigureProps) => (
  <div>
    <p className={styles.label}>{label}{explain && <Explain about={label}>{explain}</Explain>}</p>
    <p className={`${text.figure} ${styles.figure}`}>{money(value)}</p>
  </div>
)

interface Props { state: GameState; me: Player; onShowDream: () => void }

/** The figures that matter most, and how far there is to go. */
export function Headlines({ state, me, onShowDream }: Props) {
  const inGrind = me.ring === 'inner'
  return (
    <>
      <div className={styles.headlines}>
        <Figure label="Net worth" value={balanceSheet(state, me).netWorth} explain="What you own minus what you owe: what would be left if you sold everything and cleared every debt." />
        <Figure label="Cash" value={me.cash} />
        <Figure
          label="Left each payday"
          value={me.finances.cashflow}
          explain={inGrind ? 'Income minus expenses, and minus anything that goes into your pension. You get it each time you land on or pass a payday.' : 'You get it each time you land on or pass a payday.'}
        />
        <HeadlineProgress state={state} me={me} onShowDream={onShowDream} />
      </div>
      <Runway state={state} me={me} />
    </>
  )
}
