import { money } from '../../net/money'
import type { Card, Mending, Player } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { returnDetails } from '../logic/tax'
import { choseWords, mendingNews } from '../logic/mending'
import styles from './MendingNote.module.css'

interface Props { card: Card; mending: Mending; /** Whose it is. */ owner?: Player; watching?: string }

/** What needs mending and how to judge it or, once it is answered, how that turned out. An onlooker sees what could be answered. */
export function MendingNote({ card, mending, owner, watching }: Props) {
  const { answers, costs, notes, outcome } = mending
  if (outcome) {
    const news = mendingNews(card)
    return (
      <>
        <p>{news && <span className={text.note}>{news} </span>}<span className={text.quiet}>{choseWords(mending, watching)}</span></p>
        <p className={text.body}>{watching ? `Then they heard: “${outcome.text}”` : outcome.text}</p>
      </>
    )
  }
  const prices = card.return ? returnDetails(card.return) : notes ?? costs.map((cost) => (cost ? money(cost) : 'Free'))
  const thing = owner?.holdings.find(({ id }) => id === card.holdingId)
  return (
    <>
      {thing && <FactList facts={[{ label: thing.name, value: `${money(thing.cashflow)} a payday` }]} />}
      {card.repair && !watching && <p className={text.quiet}>{card.vat ? 'The words say how deep the trouble goes. Do too little and the business pays less until it is put right. Do too much and the money is wasted.' : 'The words say how deep the trouble goes. Do too little and it pays less until it is mended. Do too much and the money is wasted.'}</p>}
      {watching && (
        <ul className={styles.answers} aria-label="What they can answer">
          {answers.map((label, i) => <li key={label}><span>{label}</span><span>{prices[i]}</span></li>)}
        </ul>
      )}
    </>
  )
}
