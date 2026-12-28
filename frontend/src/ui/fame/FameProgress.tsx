import type { Fame, GameState, Player } from '../../net/protocol'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { dreamOf } from '../logic/progress'
import { scoreOf } from '../logic/standings'
import { DreamButton } from '../money/DreamButton'
import styles from '../money/Progress.module.css'
import { NextInLine } from '../relying/NextInLine'

export interface FameProps { state: GameState; me: Player; fame: Fame; onShowDream?: () => void }

export function FameProgress({ state, me, fame, onShowDream }: FameProps) {
  const dream = dreamOf(state, me)
  const score = scoreOf(state, me.id)
  return (
    <div className={styles.progress}>
      {dream && <DreamButton dream={dream} onShow={onShowDream} />}
      <p className={text.quiet}>{fame.name}, reputation {fame.reputation} of 100</p>
      <ProgressBar value={fame.reputation / 100} label="Reputation" />
      {score && <p className={styles.month}><span>Points</span><span>{score.total}</span></p>}
      <NextInLine state={state} me={me} />
    </div>
  )
}
