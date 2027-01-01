import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import { balanceSheet } from '../logic/balanceSheet'
import { Fit } from './Fit'
import { HeadlineProgress } from './HeadlineProgress'
import styles from './Headlines.module.css'
import { Month } from './Month'
import { Band } from '../table/Pages'
import { useGoToPage } from './pages'
import { Runway } from './Runway'

/** Many people take it for the score, and it is not. */
const NET_WORTH = 'What you own minus what you owe: what would be left if you sold everything and cleared every debt. It does not get you out of The Grind, and it earns no points. What your things pay you does both.'
const PAYDAY = 'You get it each time you land on or pass a payday.'

interface Props { state: GameState; me: Player; onShowDream: () => void; /** What else there is to say of the money that comes and goes. */ children?: ReactNode }

/** The first page: the figures that matter most and what every payday does to them. In The Good Life what a payday brings comes first, since that is what counts, and the way to the dream last. */
export const Headlines = (props: Props) => (props.me.ring === 'inner' ? <InGrind {...props} /> : <InGoodLife {...props} />)

const NetWorth = ({ state, me }: Pick<Props, 'state' | 'me'>) => (
  <p className={styles.worth}><span>Net worth<Explain about="Net worth">{NET_WORTH}</Explain></span> <b>{money(balanceSheet(state, me).netWorth)}</b></p>
)

function InGrind({ state, me, children }: Props) {
  const go = useGoToPage()
  return (
    <>
      <div className={`${styles.top} ${styles.grind}`}>
        <NetWorth state={state} me={me} />
        <p className={styles.label}>Cash</p>
        <Fit most={44} className={styles.most}>{money(me.cash)}</Fit>
        <Button className={styles.borrow} onClick={() => go('Borrowing')}>Borrow</Button>
      </div>
      <Runway state={state} me={me} />
      <div className={styles.each} data-beside>
        <h3 className={styles.title}>Each payday</h3>
        <Month me={me} />
      </div>
      {children}
    </>
  )
}

const InGoodLife = ({ state, me, onShowDream, children }: Props) => (
  <>
    <div className={`${styles.top} ${styles.goodLife}`}>
      <p className={styles.label}>Left each payday<Explain about="Left each payday">{PAYDAY}</Explain></p>
      <Fit most={44} className={styles.most}>{money(me.finances.cashflow)}</Fit>
      <p className={styles.cash}><span>Cash</span> <b>{money(me.cash)}</b></p>
      <NetWorth state={state} me={me} />
    </div>
    {children}
    <Band><HeadlineProgress state={state} me={me} onShowDream={onShowDream} /></Band>
  </>
)
