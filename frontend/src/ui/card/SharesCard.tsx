import { useState } from 'react'
import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { cardMoves } from '../logic/cardMoves'
import { pricePosition } from '../logic/shares'
import { takenCopy } from '../logic/takenCopy'
import { Emblem } from '../table/emblems/Emblem'
import { Figures } from '../table/Figures'
import { usePlaces } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import { FittedCard } from './FittedCard'
import { SellShares } from './SellShares'
import { ShareBuy } from './ShareBuy'
import styles from './Shares.module.css'
import { WatchedCard } from './WatchedCard'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** Shares in a company, at the price of the day: buying them, and selling what somebody has, which they may do on anybody's turn. */
export function SharesCard(props: Props) {
  const { card, state, me, act, busy } = props
  const { price = 0, low = price, high = price, cashflow = 0 } = card
  const [selling, setSelling] = useState(pricePosition(price, low, high) > 0.5)
  const { places: { form }, height } = usePlaces()
  const narrow = form === 'side' || height <= 640 // no room for the line that it stands on
  const usual = high > low && `Usually ${money(low)} to ${money(high)}.`
  const { accept, sells: [holding], finish } = cardMoves(card, state, me)
  if (!finish) return <WatchedCard {...props} />
  const mine = state.turnId === me.id
  const canBuy = accept === 'shares'
  const taken = mine && takenCopy(card, me)
  const sells = holding && (!canBuy || selling)
  const done = <Button primary={!canBuy && !holding} cue={canBuy || holding ? 'ui-cancel' : 'ui-confirm'} disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button>
  return (
    <FittedCard
      form="deal" title={card.title} emblem={<Emblem name="certificate" />}
      words={<>
        {taken && <p className={text.note}>{taken}</p>}
        <p>{card.body}</p>
        {narrow && usual && <p>{usual}</p>}
        <p>{cashflow > 0 ? 'They pay for as long as you hold them.' : 'Buy low, sell high.'} You can sell when a card for this company comes up again.</p>
      </>}
      figures={
        <div className={styles.figures}>
          <Figures first={{ value: money(price), what: 'a share' }} second={cashflow > 0 ? { value: `+${money(cashflow)}`, what: 'a share, every month' } : undefined} />
          {!narrow && usual && <Range at={pricePosition(price, low, high)}>{usual}</Range>}
        </div>
      }
      answers={<>
        {holding && canBuy && (
          <div className={styles.modes} role="group" aria-label="Buy or sell">
            <Button aria-pressed={!selling} onClick={() => setSelling(false)}>Buy more</Button>
            <Button aria-pressed={selling} onClick={() => setSelling(true)}>Sell</Button>
          </div>
        )}
        {sells ? <SellShares card={card} holding={holding} act={act} busy={busy}>{done}</SellShares> : canBuy ? <ShareBuy {...props}>{done}</ShareBuy> : done}
      </>}
    />
  )
}

/** Where today's price stands in what it usually goes for. */
const Range = ({ at, children }: { at: number; children: string }) => (
  <div className={styles.range}>
    <div aria-hidden="true"><i style={{ left: `${at * 100}%` }} /></div>
    <p>{children}</p>
  </div>
)
