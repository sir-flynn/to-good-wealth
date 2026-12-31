import type { ReactNode } from 'react'
import type { Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import text from '../common/text.module.css'
import { Swatch } from '../players/Swatch'
import styles from './Stage.module.css'

interface Props { /** Left out where what stands below has its own. */ title?: string; icon?: IconName; /** Whose card it is, when it is somebody else's. */ whose?: Player; /** A button beside the title. */ beside?: ReactNode; children?: ReactNode; actions?: ReactNode }

/** One step of a turn: a title, detail that scrolls if it must, and controls that always stay in view. */
export function Stage({ title, icon, whose, beside, children, actions }: Props) {
  return (
    <>
      {(title || whose) && <header className={styles.header}>
        <div>
          {whose && <p className={styles.whose}><Swatch colour={whose.colour} /> {whose.name}'s card</p>}
          {title && <h2 className={text.title}>{title}</h2>}
        </div>
        {beside}
        {icon && <span className={styles.icon}><Icon name={icon} size={36} /></span>}
      </header>}
      {children && <div className={styles.detail}>{children}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </>
  )
}
