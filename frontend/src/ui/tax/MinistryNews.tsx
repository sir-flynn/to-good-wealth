import type { Player } from '../../net/protocol'
import { LetterNews } from '../letter/LetterNews'

/** A letter about tax that wants nothing today, until its reader rolls. */
export function MinistryNews({ me: { name, ministry, taxes } }: { me: Player }) {
  const news = ministry?.news ?? taxes?.news
  return news ? <LetterNews news={news} to={name} /> : null
}
