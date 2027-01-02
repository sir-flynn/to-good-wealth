import { audio } from '../audio'
import styles from './Settings.module.css'

interface Props { label: string; note?: string; checked: boolean; disabled?: boolean; onChange(checked: boolean): void }

export function Switch({ label, note, checked, disabled, onChange }: Props) {
  return (
    <label className={styles.switch}>
      <span>
        <span className={styles.name}>{label}</span>
        {note && <span className={styles.note}>{note}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          audio.play(event.target.checked ? 'ui-toggle-on' : 'ui-toggle-off')
          onChange(event.target.checked)
        }}
      />
    </label>
  )
}
