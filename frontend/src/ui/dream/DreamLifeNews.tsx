import type { Player } from '../../net/protocol'
import { lookAt, useBoard } from '../../scene/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from './DreamLifeNews.module.css'

/** The latest thing this player's dream did for them, and a way to go and look at it. The camera comes back when they roll. */
export function DreamLifeNews({ me }: { me: Player }) {
  const news = me.dreamLife?.news
  const looking = useBoard((board) => board.viewing?.dreamId === me.dreamId)
  if (!news) return null
  return (
    <div className={styles.news}>
      <p className={text.body}>{news}</p>
      <Button onClick={() => lookAt(me.dreamId)}>{looking ? 'Back to the board' : 'Go and look'}</Button>
    </div>
  )
}
