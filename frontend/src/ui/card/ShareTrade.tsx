import { useState, type ReactNode } from 'react'
import type { Card, GameState, Holding, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { pricePosition } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'
import { SellShares } from './SellShares'
import { ShareBuy } from './ShareBuy'
import styles from './ShareTrade.module.css'

interface Props extends ActionSender {
  card: Card
  state: GameState
  me: Player
  canBuy: boolean
  holding?: Holding
  children: ReactNode
}

/** Buying, selling, or a choice of the two for somebody who already owns some. */
export function ShareTrade({ canBuy, holding, children, ...shared }: Props) {
  const { price = 0, low = 0, high = 0 } = shared.card
  const [selling, setSelling] = useState(pricePosition(price, low, high) > 0.5)
  if (!holding) return <ShareBuy {...shared}>{children}</ShareBuy>
  if (!canBuy) return <SellShares {...shared} holding={holding}>{children}</SellShares>
  return (
    <>
      <div className={styles.modes} role="group" aria-label="Buy or sell">
        <Button aria-pressed={!selling} onClick={() => setSelling(false)}>Buy more</Button>
        <Button aria-pressed={selling} onClick={() => setSelling(true)}>Sell</Button>
      </div>
      {selling
        ? <SellShares {...shared} holding={holding}>{children}</SellShares>
        : <ShareBuy {...shared}>{children}</ShareBuy>}
    </>
  )
}
