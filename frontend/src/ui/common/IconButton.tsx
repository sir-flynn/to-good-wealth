import type { ReactNode } from 'react'
import { audio } from '../../audio'
import { Icon } from './Icon'
import type { IconName } from './icons'
import styles from './IconButton.module.css'

interface Props { icon: IconName; label: string; onClick: () => void; expanded?: boolean; /** What else its name says, for whoever does not see its mark. */ news?: string; children?: ReactNode }

export function IconButton({ icon, label, onClick, expanded, news, children }: Props) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={news ? `${label}. ${news}` : label}
      aria-expanded={expanded}
      title={label}
      onClick={() => {
        audio.play('ui-click')
        onClick()
      }}
    >
      <Icon name={icon} size={22} weight={7} />
      {children}
    </button>
  )
}
