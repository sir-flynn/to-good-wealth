import type { GameState } from '../../net/protocol'
import { useGame, useMe } from '../../net/store'
import text from '../common/text.module.css'
import { Decision } from '../turn/Decision'
import styles from '../turn/Decisions.module.css'
import type { ActionSender } from '../turn/useAction'
import { useOncePerGame } from '../turn/useOncePerGame'
import { Crest } from './Crest'
import { PalaceLetter } from './PalaceLetter'
import own from './PalaceNews.module.css'

/** Whatever is between this player and the Palace, as their turn begins. Nobody else at the table is told any of it. */
export function PalaceNews({ state, act, busy }: ActionSender & { state: GameState }) {
  const palace = useGame(({ mine }) => mine?.palace)
  const me = useMe()
  const hint = useOncePerGame('tgw-palace-hint', Boolean(palace?.near), state)
  if (palace?.letter) {
    return (
      <ul className={styles.list} aria-label="A letter that only you can see">
        <Decision title={palace.letter.title} detail="Only you can see this. Open it, and take your time." mark={<Crest className={own.mark} />} sheet="A letter from the Palace">
          <PalaceLetter letter={palace.letter} to={me?.name ?? 'you'} act={act} busy={busy} />
        </Decision>
      </ul>
    )
  }
  if (palace?.reply) return <p className={text.note}>{palace.reply}</p>
  return palace?.near && hint ? <p className={text.quiet}>{palace.near}</p> : null
}
