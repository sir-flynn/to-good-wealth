import { audio } from '../../audio'
import { Icon } from './Icon'
import type { IconName } from './icons'
import styles from './IconButton.module.css'

interface Props { icon: IconName; label: string; onClick: () => void; expanded?: boolean }

export function IconButton({ icon, label, onClick, expanded }: Props) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      onClick={() => {
        audio.play('ui-click')
        onClick()
      }}
    >
      <Icon name={icon} size={22} weight={7} />
    </button>
  )
}
