import type { ReactNode } from 'react'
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
  if (card.kind === 'tax' && card.gain) return { figure: money(card.gain), note: 'paid back' }
  if (cost <= 0) return null
  if (card.gift && !card.taken) return { figure: money(cost), note: `and with tax relief the cause gets ${money(card.gift)}` }
  return { figure: money(cost), note: card.kind === 'dream' || (isOffer(card) && !card.taken) ? '' : 'already paid' }
}

/** The number that matters most on the card, and beside it how it compares with the player's cash. */
export function PriceLine({ card, children }: { card: Card; children?: ReactNode }) {
  const price = priceOf(card)
  if (!price) return null
  const note = children && isDeal(card) ? '' : price.note // how it compares says enough about paying it now
  return (
    <div className={styles.line}>
      <p className={styles.price}>
        <span className={`${text.figure} ${styles.figure}`}>{price.figure}</span>{note && <> <span className={text.quiet}>{note}</span></>}
      </p>
      {children}
    </div>
  )
}
