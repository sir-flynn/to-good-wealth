import { useState } from 'react'
import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { tightNote } from '../logic/affording'
import { CashAgainst } from './CashAgainst'

interface Props { price: number; me: Player; /** What saying yes adds to every payday. */ monthly?: number }

/** Beside a price: whether the player's cash covers it, before a word is read. Quiet when it does so easily. */
export function CashCheck({ price, me, monthly }: Props) {
  const short = price > me.cash
  const [wasShort, setWasShort] = useState(false)
  if (short && !wasShort) setWasShort(true)
  const tight = tightNote(price, me, monthly)
  if (!short && !wasShort && !tight) return null
  return (
    <div>
      {(short || wasShort) && <CashAgainst has={`You have ${money(me.cash)}`} have={me.cash} need={price} />}
      {tight && <p className={text.quiet}>{tight}</p>}
    </div>
  )
}
