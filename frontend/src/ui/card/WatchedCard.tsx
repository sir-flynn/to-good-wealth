import { useId } from 'react'
import { money } from '../../net/money'
import type { Card, GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { SellerNews } from '../haggling/SellerNote'
import { isPersonal } from '../logic/cardMoney'
import { lost } from '../logic/haggling'
import { Swatch } from '../players/Swatch'
import { Figures } from '../table/Figures'
import paper from '../table/PaperCard.module.css'
import { usePlaces } from '../table/usePlaces'
import styles from './WatchedCard.module.css'

/** What came of it, for everybody else. */
function settled(card: Card, name: string): string | null {
  if (card.snag) return `${name} bought it. There was a snag. ${card.snag}`
  return card.taken ? `${name} ${card.kind === 'company' ? 'said yes' : 'bought it'}.` : null
}

/** Something for sale to somebody else: what it is, the one figure that decides, and what came of it. It asks nothing of whoever looks on, so it is a slip of the same paper and no card with answers. */
export function WatchedCard({ card, state }: { card: Card; state: GameState }) {
  const id = useId()
  const { places: { form }, height } = usePlaces()
  const roomy = form === 'laptop' && height > 700 // a phone has it all beside its board
  const player = state.players.find(({ id }) => id === state.turnId)
  const name = player?.name ?? 'Somebody'
  const news = settled(card, name)
  const shares = card.kind === 'shares'
  const sum = shares ? card.price ?? 0 : card.cost ?? 0
  const asks = sum > 0 && !lost(card) && !news
  const what = shares ? 'a share' : 'to pay now'
  return (
    <div className={`${paper.card} ${styles.card}`} data-on="paper" data-paper="" data-brief={!roomy || undefined} role="group" aria-labelledby={id}>
      {player && <p className={styles.whose}><Swatch colour={player.colour} edged /> {name}'s card</p>}
      <h1 id={id} tabIndex={-1} className={paper.title}>{card.title}</h1>
      {news ? <p className={text.note}>{news}</p> : !card.haggle && <p className={styles.story}>{isPersonal(card) ? `${name} was told: “${card.body}”` : card.body}</p>}
      {asks && !roomy && <p className={styles.sum}>{money(sum)} {what}</p>}
      <SellerNews card={card} mine={false} />
      {asks && roomy && <Figures first={{ value: money(sum), what }} />}
    </div>
  )
}
