import { audio } from '../../audio'
import { useAway } from '../../scene/world/away'
import { lookWide, useBoard } from '../../scene/store'
import styles from './BayButton.module.css'
import { Icon } from './Icon'

/** Always in view: the whole bay with its dreams, and back to the board as it is played. */
export function BayButton() {
  const wide = useBoard((board) => board.wide)
  const away = useAway(({ place }) => place !== null)
  if (away) return null
  return (
    <button
      type="button"
      className={styles.button}
      aria-pressed={wide}
      onClick={() => {
        audio.play('ui-click')
        lookWide(!wide)
      }}
    >
      <Icon name={wide ? 'near' : 'wide'} size={20} weight={7} />
      {wide ? 'Back to the board' : 'See the whole bay'}
    </button>
  )
}
