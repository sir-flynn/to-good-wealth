import type { ReactNode } from 'react'
import styles from './Strip.module.css'
import { usePlaces } from './usePlaces'

interface Props {
  /** One sentence. */
  children: ReactNode
  /** What can be done about it, at most three buttons. */
  actions?: ReactNode
  /** Said at once rather than when there is a pause, for trouble alone. */
  urgent?: boolean
}

/** The one line along the edge of the table: a question to everybody, where the board is, or trouble. Its moment has `strip` or `folded`, which makes room for it. */
export function Strip({ children, actions, urgent }: Props) {
  const { places: { at, form }, height } = usePlaces()
  const [, top, , bottom] = at.strip ?? [0, 0, 0, height]
  return (
    <div className={styles.strip} style={{ ...(form === 'side' ? { top } : { bottom: height - bottom }), minHeight: bottom - top }} data-on="paper" role={urgent ? 'alert' : 'status'}>
      <p className={styles.words}>{children}</p>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}
