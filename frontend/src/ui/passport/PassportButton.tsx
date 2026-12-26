import { audio } from '../../audio'
import type { Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import { plural } from '../logic/words'
import type { OpenPanel } from '../panels'
import styles from './PassportButton.module.css'

export function PassportButton({ me, open }: { me: Player; open: OpenPanel }) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      aria-label={`Passport, ${plural(me.stamps.length, 'stamp')}`}
      onClick={() => {
        audio.play('passport-page')
        open('passport')
      }}
    >
      <Icon name="passport" size={24} />
      {me.stamps.length}
    </button>
  )
}
