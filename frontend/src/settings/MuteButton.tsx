import { audio } from '../audio'
import { useSettings } from './store'
import styles from './Settings.module.css'

/** Silences everything at a tap, and brings it back at the same levels. */
export function MuteButton() {
  const { muted, set } = useSettings()
  const label = muted ? 'Turn sound on' : 'Mute all sound'
  return (
    <button
      type="button"
      className={styles.open}
      aria-label={label}
      title={label}
      onClick={() => {
        set({ muted: !muted })
        if (muted) audio.play('ui-toggle-on')
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9V15H7L12 19V5L7 9Z" />
        <path d={muted ? 'M16 9L22 15M22 9L16 15' : 'M15.5 9A4.5 4.5 0 0 1 15.5 15M18 6A8.5 8.5 0 0 1 18 18'} />
      </svg>
    </button>
  )
}
