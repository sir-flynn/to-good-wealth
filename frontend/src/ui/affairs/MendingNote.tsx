import { money } from '../../net/money'
import type { Card, Mending, Player } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { choseWords, mendingNews } from '../logic/mending'

interface Props { card: Card; mending: Mending; /** Whose it is. */ owner?: Player }

/** What needs mending and how to judge it or, once it is answered, how that turned out. */
export function MendingNote({ card, mending, owner }: Props) {
  const { outcome } = mending
  if (outcome) {
    const news = mendingNews(card)
    return (
      <>
        <p>{news && <span className={text.note}>{news} </span>}<span className={text.quiet}>{choseWords(mending)}</span></p>
        <p className={text.body}>{outcome.text}</p>
      </>
    )
  }
  const thing = owner?.holdings.find(({ id }) => id === card.holdingId)
  return (
    <>
      {thing && <FactList facts={[{ label: thing.name, value: `${money(thing.cashflow)} a payday` }]} />}
      {card.repair && <p className={text.quiet}>The words say how deep the trouble goes. Do too little and {card.vat ? 'the business pays less until it is put right' : 'it pays less until it is mended'}. Do too much and the money is wasted.</p>}
    </>
  )
}
