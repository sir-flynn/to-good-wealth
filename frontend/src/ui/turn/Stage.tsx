import type { ReactNode } from 'react'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import text from '../common/text.module.css'
import styles from './Stage.module.css'

interface Props { title: string; icon?: IconName; children?: ReactNode; actions?: ReactNode }

/** One step of a turn: a title, detail that scrolls if it must, and controls that always stay in view. */
export function Stage({ title, icon, children, actions }: Props) {
  return (
    <>
      <header className={styles.header}>
        <h2 className={text.title}>{title}</h2>
        {icon && <span className={styles.icon}><Icon name={icon} size={36} /></span>}
      </header>
      {children && <div className={styles.detail}>{children}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </>
  )
}
