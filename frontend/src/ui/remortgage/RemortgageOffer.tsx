import { useEffect, useRef, useState, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { Player, Remortgage, RemortgageQuote } from '../../net/protocol'
import text from '../common/text.module.css'
import type { ActionSender } from '../turn/useAction'
import { Quotes } from './Quotes'
import styles from './RemortgageOffer.module.css'

interface Props extends ActionSender { remortgage: Remortgage; me: Player; /** What to say while there is nothing on offer. */ children: ReactNode }

/** Borrowing more against one home or property: what is on offer, and what has just been taken. */
export function RemortgageOffer({ remortgage, me, act, busy, children }: Props) {
  const { id, owed, quotes } = remortgage
  const [asked, setAsked] = useState<RemortgageQuote | null>(null)
  const done = useRef<HTMLParagraphElement>(null)
  const taken = asked?.owed === owed ? asked : null

  // The button that was pressed has gone, so bring keyboard users to what it did.
  useEffect(() => {
    if (taken && document.activeElement === document.body) done.current?.focus()
  }, [taken])

  const take = (quote: RemortgageQuote) => {
    setAsked(quote)
    act({ type: 'remortgage', holdingId: id, owed: quote.owed })
  }
  return (
    <>
      {taken && <p ref={done} tabIndex={-1} className={`${text.note} ${styles.done}`}>You took {money(taken.cash)}. The mortgage is now {money(owed)}.</p>}
      {quotes.length > 0 ? <Quotes remortgage={remortgage} me={me} busy={busy} onTake={take} /> : children}
    </>
  )
}
