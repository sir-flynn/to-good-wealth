import type { ReactNode } from 'react'
import styles from './Entry.module.css'
import { Picture, type PictureName } from './pictures'

interface Props {
  picture: PictureName
  label: string
  /** The figure it is known by, and what that is. */
  figure: string
  unit?: string
  detail?: ReactNode
  /** With the figure under the name, for longer figures and longer buttons. */
  stacked?: boolean
  /** The one button beside it. */
  action?: ReactNode
  /** Whatever else there is to say or do about it, below. */
  children?: ReactNode
}

/** Something owned or owed: a picture, its name, its figure, and perhaps something to do about it. */
export function Entry({ picture, label, figure, unit, detail, stacked, action, children }: Props) {
  return (
    <li className={`${styles.entry} ${stacked ? styles.stacked : ''} ${action ? styles.acts : ''}`}>
      <span className={styles.picture}><Picture name={picture} /></span>
      <p className={styles.name}>{label}</p>{' '}
      <p className={styles.sum}><b>{figure}</b>{unit && <> <span>{unit}</span></>}</p>{' '}
      {detail && <p className={styles.detail}>{detail}</p>}
      {action && <div className={styles.action}>{action}</div>}
      {children && <div className={styles.more}>{children}</div>}
    </li>
  )
}
