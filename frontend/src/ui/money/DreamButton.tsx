import type { Dream } from '../../net/protocol'
import { lookAt, useBoard } from '../../scene/store'
import { audio } from '../../audio'
import { Icon } from '../common/Icon'
import styles from './DreamButton.module.css'

/** The player's dream by name. Pressing it takes the camera over to where the dream stands, and back again. */
export function DreamButton({ dream, onShow }: { dream: Dream; onShow?: () => void }) {
  const looking = useBoard((board) => board.viewing?.dreamId === dream.id)
  return (
    <button
      type="button"
      className={styles.dream}
      aria-pressed={looking}
      aria-label={`Look at your dream, ${dream.name}`}
      onClick={() => {
        audio.play('ui-click')
        lookAt(dream.id)
        if (!looking) onShow?.()
      }}
    >
      <Icon name="kind:dream" size={20} weight={7} />
      <span>Your dream, <span className={styles.name}>{dream.name}</span></span>
    </button>
  )
}
