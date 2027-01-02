import type { ReactNode } from 'react'
import { audio } from '../../audio'
import { toMove } from '../turn/movePanel'
import styles from './Tip.module.css'
import { setTips } from './tips'

/** A word for somebody new, with the way to have no more of them. */
export const Tip = ({ children }: { children: ReactNode }) => (
  <div className={styles.tip} role="note" aria-label="Tip">
    {children}
    <button
      type="button"
      className={styles.off}
      onClick={() => {
        audio.play('ui-toggle-off')
        toMove() // the button is about to go, and would leave the keyboard nowhere
        setTips(false)
      }}
    >
      No more tips
    </button>
  </div>
)
