import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'
import styles from './Passport.module.css'
import { PassportStamp } from './PassportStamp'

interface Props { state: GameState; me: Player; onClose: () => void }

export function Passport({ state, me, onClose }: Props) {
  const dream = dreamOf(state, me)
  const missing = dream ? dreamGap(me, dream).stamps : 0
  return (
    <Dialog title="Passport" onClose={onClose}>
      {dream && (
        <p className={missing > 0 ? text.body : text.note}>
          {missing > 0
            ? `${dream.name} needs ${plural(dream.stamps, 'stamp')}. You have ${me.stamps.length}. Say yes to dinners, stays and trips to collect more.`
            : `You have the ${plural(dream.stamps, 'stamp')} ${dream.name} needs.`}
        </p>
      )}
      <ul className={styles.page} aria-label="Stamps">
        {me.stamps.map((stamp, i) => <PassportStamp key={stamp.name} stamp={stamp} index={i} />)}
        {Array.from({ length: missing }, (_, i) => <li key={i} className={styles.empty} aria-hidden="true" />)}
      </ul>
    </Dialog>
  )
}
