import { money } from '../../net/money'
import type { Card, GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { SellerNews } from '../haggling/SellerNote'
import { isPersonal } from '../logic/cardMoney'
import { lost } from '../logic/haggling'
import { Swatch } from '../players/Swatch'
import { Figures } from '../table/Figures'
import { usePlaces } from '../table/usePlaces'
import { PaperCard } from '../table/PaperCard'
import styles from './WatchedCard.module.css'

/** What came of it, for everybody else. */
function settled(card: Card, name: string): string | null {
  if (card.snag) return `${name} bought it. There was a snag. ${card.snag}`
  return card.taken ? `${name} ${card.kind === 'company' ? 'said yes' : 'bought it'}.` : null
}

/** Something for sale to somebody else: what it is, the one figure that decides, and what came of it. */
export function WatchedCard({ card, state }: { card: Card; state: GameState }) {
  const player = state.players.find(({ id }) => id === state.turnId)
  const name = player?.name ?? 'Somebody'
  const news = settled(card, name)
  const shares = card.kind === 'shares'
  const { places: { form }, height } = usePlaces()
  const roomy = form === 'laptop' && height > 640 // a phone has it all beside its board
  const sum = shares ? card.price ?? 0 : card.cost ?? 0
  const asks = sum > 0 && !lost(card) && !news
  const what = shares ? 'a share' : 'to pay now'
  return (
    <PaperCard
      form="deal" title={card.title}
      whose={player && <p className={styles.whose}><Swatch colour={player.colour} edged /> {name}'s card</p>}
      words={<>
        {news ? <p className={text.note}>{news}</p> : !card.haggle && <p className={styles.story}>{isPersonal(card) ? `${name} was told: “${card.body}”` : card.body}</p>}
        {asks && !roomy && <p className={styles.sum}>{money(sum)} {what}</p>}
        <SellerNews card={card} mine={false} />
      </>}
      figures={asks && roomy && <Figures first={{ value: money(sum), what }} />}
    />
  )
}
