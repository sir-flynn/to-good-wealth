import { useState } from 'react'
import { Icon } from '../ui/common/Icon'
import { HowToPlay } from '../ui/help/HowToPlay'
import styles from './CornerTools.module.css'
import { MuteButton } from './MuteButton'
import { SettingsButton, SettingsIcon } from './SettingsButton'
import { SettingsDialog } from './SettingsDialog'
import { useWide } from './useWide'

/** Help, sound and settings for the screens before a game. Where there is less room the settings stand alone, with the other two in them. */
export function CornerTools({ inLobby }: { inLobby?: boolean }) {
  const roomy = useWide()
  return (
    <div className={styles.tools}>
      {roomy ? <>{inLobby && <Help />}<MuteButton /><SettingsButton /></> : <All inLobby={inLobby} />}
    </div>
  )
}

function Help() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={styles.open} aria-label="How to play" title="How to play" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="help" size={22} weight={8} /></button>
      {open && <HowToPlay onClose={() => setOpen(false)} />}
    </>
  )
}

function All({ inLobby }: { inLobby?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={styles.open}
        aria-label="Settings, sound and help"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <SettingsIcon />
      </button>
      {open && <SettingsDialog inLobby={inLobby} onClose={() => setOpen(false)} />}
    </>
  )
}
