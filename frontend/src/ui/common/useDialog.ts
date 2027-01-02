import { type MouseEvent, type SyntheticEvent, useLayoutEffect, useRef } from 'react'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { motion } from '../table/motion'

/** What every sheet needs: to open over all else, with the focus on its title, and to close by Escape, a press beside it or `close`. The browser traps the focus and hands it back. */
export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const lost = useGame(({ status }) => status === 'reconnecting') // said on the board too, which this covers

  // A layout effect closes it while it is still in the page, which is what lets the browser hand focus back.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    // the browser would take the first control, and React's autoFocus does nothing for a heading
    document.getElementById(dialog?.getAttribute('aria-labelledby') ?? '')?.focus({ preventScroll: true })
    audio.play('ui-panel-open')
    const closes = dialog && motion.opens?.(dialog)
    return () => {
      closes?.()
      dialog?.close()
    }
  }, [])

  const close = () => {
    audio.play('ui-panel-close')
    onClose()
  }
  const dialog = {
    ref,
    onCancel: (event: SyntheticEvent) => {
      if (event.target !== ref.current) return // from something opened within this, which closes alone
      event.preventDefault()
      close()
    },
    onClick: (event: MouseEvent) => { if (event.target === ref.current) close() },
  }
  return { dialog, close, lost }
}
