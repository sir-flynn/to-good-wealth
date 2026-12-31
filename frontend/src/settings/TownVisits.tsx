import { audio } from '../audio'
import type { Choices } from './defaults'
import { useSettings } from './store'
import styles from './Settings.module.css'

const OPTIONS: { value: Choices['townVisits']; name: string; note: string }[] = [
  { value: 'all', name: 'Everybody\'s', note: 'A short look at yours, and now and then at somebody else\'s.' },
  { value: 'mine', name: 'Only mine', note: 'The camera stays at the board for the others.' },
  { value: 'none', name: 'None', note: 'It never goes by itself. Press a town to visit it.' },
]

/** Whose changes in the towns the camera goes to see. */
export function TownVisits() {
  const { townVisits, reducedMotion, set } = useSettings()
  return (
    <fieldset className={styles.group}>
      <legend>Show me changes in the towns</legend>
      {OPTIONS.map(({ value, name, note }) => (
        <label key={value} className={styles.option}>
          <input
            type="radio"
            name="town-visits"
            disabled={reducedMotion}
            checked={(reducedMotion ? 'none' : townVisits) === value}
            onChange={() => {
              audio.play('ui-click')
              set({ townVisits: value })
            }}
          />
          <span>
            <span className={styles.name}>{name}</span>
            <span className={styles.note}>{note}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}
