import type { ReactNode } from 'react'
import styles from './Column.module.css'
import { Explain } from './Explain'

interface Props { title: string; /** Behind the question mark. */ explain?: string; /** For whatever leads here, which then takes the focus to it. */ id?: string; children: ReactNode }

/** One part of a wide sheet, under a ruled heading. */
export function Column({ title, explain, id, children }: Props) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={styles.column}>
      <h3 className={styles.heading}>{title}{explain && <Explain about={title}>{explain}</Explain>}</h3>
      {children}
    </section>
  )
}

/** Sets columns side by side as far as the sheet has room for them. */
export const Columns = ({ children }: { children: ReactNode }) => <div className={styles.columns}>{children}</div>
