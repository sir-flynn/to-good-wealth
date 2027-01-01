import { useState } from 'react'
import { SettingsDialog } from './SettingsDialog'
import styles from './Settings.module.css'

/** In a game, the same sheet is where people look for a way to stop. */
export function SettingsButton({ inGame }: { inGame?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={styles.open} aria-label="Settings" aria-haspopup="dialog" onClick={() => setOpen(true)}><SettingsIcon /></button>
      {open && <SettingsDialog inGame={inGame} onClose={() => setOpen(false)} />}
    </>
  )
}

export const SettingsIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7H12M18 7H21M3 17H6M12 17H21M12 4H18V10H12ZM6 14H12V20H6Z" /></svg>
)
