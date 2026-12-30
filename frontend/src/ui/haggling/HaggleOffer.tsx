import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Offer } from '../card/Offer'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { useUnfold } from '../common/useUnfold'
import { choices } from '../logic/haggling'
import type { ActionSender } from '../turn/useAction'
import styles from './Haggling.module.css'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; children: ReactNode }

const DISCOUNT =
  'A lower price comes off the deposit you pay today first, down to half of it. Anything more comes off the mortgage, so you keep more when you sell. What it pays or costs each month stays the same. Being turned down does not touch your credit score.'

/** A deal with a seller still willing to talk. Buying at the asking price stays one press away. Until they have made an offer once, it looks no wiser than making one. */
export function HaggleOffer({ card, state, me, act, busy, children }: Props) {
  const { open, toggle, whenSettled, goTo } = useUnfold<'offers'>()
  return (
    <>
      {open && (
        <div ref={goTo} tabIndex={-1} className={styles.offers} role="group" aria-label="Your offer">
          <p className={text.quiet}>You get one offer, and the seller may sell to somebody else. You can still walk away afterwards.<Explain about="a lower price worth">{DISCOUNT}</Explain></p>
          {choices(card).map(({ price, note }) => (
            <Button key={price} className={styles.offer} disabled={busy} onClick={() => whenSettled(() => act({ type: 'haggle', amount: price }))}>
              <span>Offer {money(price)}</span> <span className={styles.note}>{note}</span>
            </Button>
          ))}
        </div>
      )}
      <Offer card={card} state={state} me={me} act={act} busy={busy} talking={open !== null} even={!me.haggled}>
        <Button aria-expanded={open !== null} disabled={busy} onClick={() => toggle('offers')}>{open ? 'No offer' : 'Make an offer'}</Button>
        {children}
      </Offer>
    </>
  )
}
