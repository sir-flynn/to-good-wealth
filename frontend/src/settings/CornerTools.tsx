import { useState } from 'react'
import { audio } from '../audio'
import { Icon } from '../ui/common/Icon'
import { HowToPlay } from '../ui/help/HowToPlay'
import styles from './CornerTools.module.css'
import { MuteButton } from './MuteButton'
import { SettingsButton } from './SettingsButton'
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
        onClick={() => {
          audio.play('ui-click')
          setOpen(true)
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7H12M18 7H21M3 17H6M12 17H21M12 4H18V10H12ZM6 14H12V20H6Z" /></svg>
      </button>
      {open && <SettingsDialog inLobby={inLobby} onClose={() => setOpen(false)} />}
    </>
  )
}
