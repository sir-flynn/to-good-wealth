import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from './DreamLifeNews.module.css'
import { useLook } from './useLook'

/** The latest thing this player's dream did for them, and a way to go and look at it. The camera comes back when they roll. */
export function DreamLifeNews({ me }: { me: Player }) {
  const news = me.dreamLife?.news
  const look = useLook(me.dreamId, 'Go and look')
  if (!news) return null
  return (
    <div className={styles.news}>
      <p className={text.body}>{news}</p>
      <Button aria-busy={look.coming || undefined} onClick={look.press}>{look.words}</Button>
    </div>
  )
}
