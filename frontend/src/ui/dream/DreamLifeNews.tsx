import { useEffect, useState } from 'react'
import type { Player } from '../../net/protocol'
import { view } from '../../scene/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from './DreamLifeNews.module.css'

/** The latest thing this player's dream did for them, and a way to go and look at it. The camera comes back when they roll. */
export function DreamLifeNews({ me }: { me: Player }) {
  const news = me.dreamLife?.news
  const [looking, setLooking] = useState(false)
  useEffect(() => {
    if (!looking) return
    view(me.dreamId)
    return () => view(null)
  }, [looking, me.dreamId])
  if (!news) return null
  return (
    <div className={styles.news}>
      <p className={text.body}>{news}</p>
      <Button aria-pressed={looking} onClick={() => setLooking(!looking)}>{looking ? 'Back to the board' : 'Go and look'}</Button>
    </div>
  )
}
