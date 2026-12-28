import { useState, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { tightNote } from '../logic/affording'
import { CashAgainst } from './CashAgainst'

export interface Asked {
  /** 0 where nothing is asked. */
  price: number
  me: Player
  /** What saying yes adds to every payday. */
  monthly?: number
  /** A hotel, whose bill comes with every payday but the first. */
  stay?: boolean
  /** Something else on the card says what would be left. */
  leftIsSaid?: boolean
}

/** What to put beside a price: whether the player's cash covers it, before a word is read. Null when it does so easily. */
export function useCashCheck({ price, me, monthly, stay, leftIsSaid }: Asked): ReactNode {
  const short = price > me.cash
  const [wasShort, setWasShort] = useState(false)
  if (short && !wasShort) setWasShort(true)
  const compare = price > 0 && (short || wasShort)
  const tight = leftIsSaid ? null : tightNote(price, me, monthly, stay)
  if (!compare && !tight) return null
  return (
    <div>
      {compare && <CashAgainst has={`You have ${money(me.cash)}`} have={me.cash} need={price} />}
      {tight && <p className={text.quiet}>{tight}</p>}
    </div>
  )
}
