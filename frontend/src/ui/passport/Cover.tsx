import type { ReactNode } from 'react'
import { Opened } from '../table/Opened'
import styles from './Cover.module.css'
import { OwnPlaces } from './OwnPlaces'

interface Props { title: string; closes: string; /** Bound in maroon, in two pages with a spine, or a picture in its frame. */ as: 'passport' | 'picture'; onClose: () => void; children: ReactNode }

/** An opened thing in covers of its own. Where there is room, the button that closes it lies beside it on the table. */
export const Cover = ({ title, closes, as, onClose, children }: Props) => (
  <OwnPlaces>
    <Opened title={title} closes={closes} onClose={onClose}>
      <div className={`${styles.cover} ${styles[as]}`}>{children}</div>
    </Opened>
  </OwnPlaces>
)
