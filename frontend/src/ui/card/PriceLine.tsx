import type { Card } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { manyOf } from '../logic/assetClass'
import { acceptCost, isDeal, isOffer } from '../logic/cardMoney'
import { lost } from '../logic/haggling'
import styles from './PriceLine.module.css'

function priceOf(card: Card): { figure: string; note: string } | null {
  if (card.kind === 'market') return card.mult ? { figure: `${card.mult}%`, note: `of what it is worth. Wants: ${manyOf(card.class ?? '')}` } : null
  if (card.kind === 'shares') return { figure: money(card.price ?? 0), note: 'a share' }
  if (lost(card)) return null
  const cost = acceptCost(card)
  if (isDeal(card) && !card.taken) return { figure: money(cost), note: 'to pay now' }
  if (cost <= 0) return null
  if (card.gift && !card.taken) return { figure: money(cost), note: `and with tax relief the cause gets ${money(card.gift)}` }
  return { figure: money(cost), note: card.kind === 'dream' || (isOffer(card) && !card.taken) ? '' : 'already paid' }
}

/** The number that matters most on the card. */
export function PriceLine({ card }: { card: Card }) {
  const price = priceOf(card)
  if (!price) return null
  return (
    <p className={styles.price}>
      <span className={`${text.figure} ${styles.figure}`}>{price.figure}</span>{price.note && <> <span className={text.quiet}>{price.note}</span></>}
    </p>
  )
}
