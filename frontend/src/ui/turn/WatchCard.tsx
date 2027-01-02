import type { Card, GameState } from '../../net/protocol'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import { publicPlayer } from '../table/public'
import { SmallCard } from './SmallCard'
import { watchedCard } from './watched'
import styles from './WatchCard.module.css'

/** Somebody else's card, for whoever looks on and has nothing to answer: what it is, one figure, and what came of it. */
export function WatchCard({ card, state }: { card: Card; state: GameState }) {
  const player = state.players.find(({ id }) => id === state.turnId)
  if (!player) return null
  const them = publicPlayer(player)
  const { title, words, figure, came, sealed } = watchedCard(card, them, state)
  return (
    <SmallCard title={title} colour={them.colour} emblem={<Emblem name={sealed ? 'envelope' : emblemOf(card)} />}>
      <p className={styles.words}>{words}</p>
      {figure && <p className={styles.figure}><b>{figure.value}</b> {figure.what}</p>}
      {came && <p className={styles.came}>{came}</p>}
    </SmallCard>
  )
}
