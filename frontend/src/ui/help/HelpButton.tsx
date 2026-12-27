import { useState } from 'react'
import { audio } from '../../audio'
import { HowToPlay } from './HowToPlay'

/** The rules by name, for somebody who has not started yet and would not know what a question mark was for. */
export function HelpButton({ className }: { className: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          audio.play('ui-click')
          setOpen(true)
        }}
      >
        How to play
      </button>
      {open && <HowToPlay onClose={() => setOpen(false)} />}
    </>
  )
}
