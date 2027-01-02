import type { ReactNode } from 'react'
import text from '../common/text.module.css'
import { Swatch } from '../players/Swatch'
import styles from './YesOrNo.module.css'

/** Over the title: whose card this is, or whom the news is about, with the colour of their piece. */
export const Whose = ({ colour, children }: { colour: string; children: ReactNode }) => <p className={`${text.quiet} ${styles.whose}`}><Swatch colour={colour} /> <span>{children}</span></p>
