import { useRef, useState, type ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Offer } from '../card/Offer'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { choices } from '../logic/haggling'
import type { ActionSender } from '../turn/useAction'
import styles from './Haggling.module.css'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

const SETTLE_MS = 450 // so that a double tap on the button that opens the offers cannot send one

const DISCOUNT =
  'A lower price shrinks the deposit you pay today and the mortgage by the same share. You owe less, so you keep more when you sell. What it pays or costs each month stays the same.'

// The offers open below the figures, which may be out of sight.
const bringIntoView = (offers: HTMLElement | null) => offers?.scrollIntoView({ block: 'start' })

/** A deal with a seller still willing to talk. Buying at the asking price stays one press away. */
export function HaggleOffer({ card, state, me, act, busy, children }: Props) {
  const [open, setOpen] = useState(false)
  const openedAt = useRef(0)
  const toggle = () => {
    openedAt.current = performance.now()
    setOpen(!open)
  }
  const offer = (amount: number) => {
    if (performance.now() - openedAt.current > SETTLE_MS) act({ type: 'haggle', amount })
  }
  return (
    <>
      {open && (
        <div ref={bringIntoView} className={styles.offers} role="group" aria-label="Your offer">
          <p className={text.quiet}>You get one offer, and the seller may sell to somebody else.<Explain about="a lower price worth">{DISCOUNT}</Explain></p>
          {choices(card).map(({ price, note }) => (
            <Button key={price} className={styles.offer} disabled={busy} onClick={() => offer(price)}>
              <span>Offer {money(price)}</span> <span className={styles.note}>{note}</span>
            </Button>
          ))}
        </div>
      )}
      <Offer card={card} state={state} me={me} act={act} busy={busy}>
        <Button aria-expanded={open} disabled={busy} onClick={toggle}>{open ? 'No offer' : 'Make an offer'}</Button>
        {children}
      </Offer>
    </>
  )
}
