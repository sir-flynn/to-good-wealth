import type { ReactNode, Ref } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { cashNeeded } from '../logic/cardMoney'
import { choosesQuarter } from '../quarters/QuarterChoice'
import type { ActionSender } from '../turn/useAction'
import styles from './Haggling.module.css'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; /** Turns to the offers. */ onTurn?: () => void; /** Turns to where it may stand. */ onPlace?: () => void; opener?: Ref<HTMLButtonElement>; children: ReactNode }

/** The answers to a seller still willing to talk. Buying at the asking price stays one press away for whoever has the money, and for anybody else it stands with the offers. */
export function HaggleOffer({ card, state, me, act, busy, onTurn, onPlace, opener, children }: Props) {
  const payable = cashNeeded(card) <= me.cash
  const placed = choosesQuarter(card, state)
  return (
    <div className={styles.front}>
      {payable && <Button primary={Boolean(me.haggled)} disabled={busy} onClick={placed ? onPlace : () => act({ type: 'buy' })}>Buy it</Button>}
      <Button ref={opener} aria-expanded={false} disabled={busy} onClick={onTurn}>Make an offer</Button>
      {children}
    </div>
  )
}
