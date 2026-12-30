import { useState } from 'react'
import { audio } from '../../audio'
import { Dialog } from '../common/Dialog'
import { ForReal } from './ForReal'
import styles from './HelpLink.module.css'
import { FOR_REAL } from './words'

/** Never far from the question, for anybody it is not a game for. */
export function HelpLink() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={styles.link}
        aria-haspopup="dialog"
        onClick={() => {
          audio.play('ui-click')
          setOpen(true)
        }}
      >
        {FOR_REAL}
      </button>
      {open && <Dialog title={FOR_REAL} onClose={() => setOpen(false)}><ForReal /></Dialog>}
    </>
  )
}
