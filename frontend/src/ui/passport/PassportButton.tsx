import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import { stampCount, stampWords } from '../logic/dreamRoute'
import type { OpenPanel } from '../panels'
import styles from './PassportButton.module.css'

export function PassportButton({ state, me, open }: { state: GameState; me: Player; open: OpenPanel }) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      aria-label={`Passport, ${stampWords(state, me)}`}
      onClick={() => {
        audio.play('passport-page')
        open('passport')
      }}
    >
      <Icon name="passport" size={24} />
      {stampCount(state, me)}
    </button>
  )
}
