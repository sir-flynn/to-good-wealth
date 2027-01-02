import type { KeyboardEvent, ReactNode, Ref } from 'react'
import more from '../common/more.module.css'
import styles from './EndPaper.module.css'

interface Props {
  ref?: Ref<HTMLElement>
  /** What it is called, by its own heading or else in words. */
  titled?: string
  label?: string
  /** Changes with the page, which then begins at its top. */
  page?: number
  /** As high as its place, so that nothing in it moves when a row is opened. */
  whole?: boolean
  /** A new page is read out. */
  live?: boolean
  onKeyDown?: (event: KeyboardEvent) => void
  children: ReactNode
  /** Always in view, under what scrolls. */
  foot: ReactNode
}

/** The one paper on the table as the game ends. */
export function EndPaper({ ref, titled, label, page, whole, live, onKeyDown, children, foot }: Props) {
  return (
    <section ref={ref} className={`${styles.paper} ${whole ? styles.whole : ''}`} data-whole={whole || undefined} data-on="paper" tabIndex={label ? -1 : undefined} aria-labelledby={titled} aria-label={label} onKeyDown={onKeyDown}>
      <div key={page} className={`${styles.content} ${more.more}`} aria-live={live ? 'polite' : undefined}>{children}</div>
      <div className={styles.foot}>{foot}</div>
    </section>
  )
}
