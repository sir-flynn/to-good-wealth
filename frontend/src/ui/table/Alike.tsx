import type { ReactNode } from 'react'
import styles from './Alike.module.css'

/** Dresses whatever buttons are inside as the answers to a card, all of one size and none dearer-looking than another. */
export const Alike = ({ children }: { children: ReactNode }) => <div className={styles.answers}>{children}</div>
