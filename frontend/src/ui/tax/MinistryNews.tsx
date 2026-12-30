import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'

/** A letter that wants nothing today, until its reader rolls. */
export function MinistryNews({ me: { ministry, taxes } }: { me: Player }) {
  const news = ministry?.news ?? taxes?.news
  if (!news) return null
  const { title, body } = news
  return (
    <div>
      <p className={text.note}>{title}</p>
      <p className={text.body}>{body}</p>
    </div>
  )
}
