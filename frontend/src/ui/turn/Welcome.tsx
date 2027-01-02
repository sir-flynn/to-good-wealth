import type { FC } from 'react'
import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { Explain } from '../common/Explain'
import { arrivalLines } from '../logic/arrival'
import { incomeLines } from '../logic/balanceSheet'
import { creditWorth } from '../logic/credit'
import { STOPS_AT_DREAM } from '../logic/progress'
import type { PaperForm } from '../table/PaperCard'
import { PensionResult } from '../pension/PensionResult'
import { ArrivalNote } from '../relying/ArrivalNote'
import type { DealtCard } from './Dealt'
import { emblem } from './emblems'
import { Read, WELCOME } from './Read'
import styles from './Welcome.module.css'

/** The way out of The Grind. */
const DOOR = emblem(<><path d="M0 154H200V200H0Z" fill="#7a4353" /><circle cx="130" cy="74" r="38" fill="#ffb469" /><path d="M84 154H116L146 200H62Z" fill="#ffb469" /><path d="M30 54H112V154H30Z" fill="#2e1a47" /><path d="M42 54L84 72V176L42 154Z" fill="#f4e9ef" /><path d="M70 108H76V120H70Z" fill="#bc9a66" /></>)

/** On the turn a player leaves The Grind. It comes once in a game, so it is a download of its own. */
export const Welcome = ({ as: As, me, onRead, onClose, only }: { as: FC<DealtCard & { form: PaperForm; onClose: () => void }>; me: Player; onRead: () => void; onClose: () => void; only?: boolean }) =>
  <As form="report" title={WELCOME} emblem={DOOR} words={<WelcomeWords me={me} />} figures={<EachPayday me={me} />} answers={<Read onRead={onRead} only={only} />} onClose={onClose} />

/** What came with them, and what else has changed. */
function WelcomeWords({ me }: { me: Player }) {
  const secret = useGame((game) => game.mine?.arrival)
  const worth = creditWorth(me)
  const { carried } = me
  return (
    <>
      <p>You are out of The Grind{carried ? ', and what you built came with you' : ''}.</p>
      {carried ? arrivalLines(me, carried).map((line) => <p key={line}>{line}</p>) : <p>The first payday is already in your cash. Your old loans and monthly expenses are gone.</p>}
      {secret && <p>{secret}</p>}
      <p>{STOPS_AT_DREAM}</p>
      {worth && <p>{worth} There are no loans out here, so you can stop thinking about it.</p>}
      <ArrivalNote me={me} />
      <PensionResult me={me} />
    </>
  )
}

/** What each payday brings out here, and from what. */
function EachPayday({ me }: { me: Player }) {
  const lines = me.carried ? incomeLines(me) : []
  return (
    <section aria-label="What came with you">
      {lines.length > 0 && <div className={styles.bar} aria-hidden="true">{lines.map(({ id, value }) => <i key={id} style={{ flexGrow: Math.max(0, value) }} />)}</div>}
      <dl className={styles.lines}>
        {lines.map(({ id, label, value }) => <div key={id}><dt><i aria-hidden="true" />{label}</dt><dd>{money(value)}</dd></div>)}
        <div className={styles.total}><dt>Each payday<Explain about="a payday out here">A payday out here is worth a hundred of the old ones.</Explain></dt><dd>{money(me.outerIncome)}</dd></div>
      </dl>
    </section>
  )
}
