import { useEffect, useRef, useState, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { Player, Remortgage, RemortgageQuote } from '../../net/protocol'
import text from '../common/text.module.css'
import { quoteTaken, takeQuote } from '../logic/remortgage'
import type { ActionSender } from '../turn/useAction'
import { Quotes } from './Quotes'
import styles from './RemortgageOffer.module.css'

interface Props extends ActionSender { remortgage: Remortgage; me: Player; /** What to say while there is nothing on offer. */ children: ReactNode }

/** Borrowing more against one home or property: what is on offer, and what has just been taken. */
export function RemortgageOffer({ remortgage, me, act, busy, children }: Props) {
  const [before, setBefore] = useState(remortgage)
  const [taken, setTaken] = useState<RemortgageQuote>()
  const done = useRef<HTMLParagraphElement>(null)

  // Goes by what the mortgage became, not by what was pressed, since a press can be ignored or refused.
  if (remortgage !== before) {
    setBefore(remortgage)
    if (remortgage.owed !== before.owed) setTaken(quoteTaken(before, remortgage))
  }

  // The button that was pressed has gone, so bring keyboard users to what it did.
  useEffect(() => {
    if (taken && document.activeElement === document.body) done.current?.focus()
  }, [taken])

  return (
    <>
      {taken && <p ref={done} tabIndex={-1} className={`${text.note} ${styles.done}`}>You took {money(taken.cash)}. The mortgage is now {money(taken.owed)}.</p>}
      {remortgage.quotes.length > 0 ? <Quotes remortgage={remortgage} me={me} busy={busy} onTake={(quote) => act(takeQuote(remortgage, quote))} /> : children}
    </>
  )
}
