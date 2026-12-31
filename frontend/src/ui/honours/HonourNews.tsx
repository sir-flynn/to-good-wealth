import type { GameState } from '../../net/protocol'
import { useGame, useMe } from '../../net/store'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { Decision } from '../turn/Decision'
import styles from '../turn/Decisions.module.css'
import type { ActionSender } from '../turn/useAction'
import { useOncePerGame } from '../turn/useOncePerGame'
import { OfferLetter } from './OfferLetter'
import own from './HonourNews.module.css'

/** Whatever is between this player and the Cabinet Office, as their turn begins. Nobody else at the table is told any of it. */
export function HonourNews({ state, act, busy }: ActionSender & { state: GameState }) {
  const news = useGame(({ mine }) => mine?.honours)
  const me = useMe()
  const hint = useOncePerGame('tgw-honour-hint', Boolean(news?.near), state)
  if (news?.letter) {
    return (
      <ul className={styles.list} aria-label="A letter that only you can see">
        <Decision title={news.letter.title} detail="Only you can see this. Open it, and take your time." mark={<span className={own.mark}><Icon name="kind:letter" size={20} /></span>} sheet="A letter in confidence">
          <OfferLetter letter={news.letter} to={me?.name ?? 'you'} act={act} busy={busy} />
        </Decision>
      </ul>
    )
  }
  if (news?.reply) return <p className={text.note}>{news.reply}</p>
  return news?.near && hint ? <p className={text.quiet}>{news.near}</p> : null
}
