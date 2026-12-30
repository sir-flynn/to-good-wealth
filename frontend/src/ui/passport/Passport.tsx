import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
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
  const { stamps: missing, cash } = dream ? dreamGap(me, dream) : { stamps: 0, cash: 0 }
  const saving = me.ring === 'outer' && !hasDream(me) && cash > 0 ? ` You still need ${money(cash)} in cash.` : ''
  return (
    <Dialog title="Passport" onClose={onClose}>
      {dream && (
        <p className={missing > 0 ? text.body : text.note}>
          {missing > 0
            ? `You have ${me.stamps.length} of the ${plural(dream.stamps, 'stamp')} ${dream.name} needs. Say yes to dinners, stays and trips to collect more.`
            : `You have the ${plural(dream.stamps, 'stamp')} ${dream.name} needs.${state.encore ? '' : ' Each one more is worth 3 points at the end.'}${saving}`}
        </p>
      )}
      <ul className={styles.page} aria-label="Stamps">
        {me.stamps.map((stamp, i) => <PassportStamp key={stamp.name} stamp={stamp} index={i} />)}
        {Array.from({ length: missing }, (_, i) => <li key={i} className={styles.empty} aria-hidden="true" />)}
      </ul>
    </Dialog>
  )
}
