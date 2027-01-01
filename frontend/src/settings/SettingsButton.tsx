import styles from './Settings.module.css'

/** What it opens is kept by whoever draws it: a window made wider puts another button in its place, and the sheet has to stay. */
export const SettingsButton = ({ onOpen }: { onOpen: () => void }) => (
  <button type="button" className={styles.open} aria-label="Settings" aria-haspopup="dialog" onClick={onOpen}><SettingsIcon /></button>
)

export const SettingsIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7H12M18 7H21M3 17H6M12 17H21M12 4H18V10H12ZM6 14H12V20H6Z" /></svg>
)
