import { Fragment } from 'react'
import { audio } from '../audio'
import { HEAT_NOTE, LEVEL_NAMES, LEVEL_NOTES } from './copy'
import { LEVELS, type Quality } from './levels'
import { ReloadNote } from './ReloadNote'
import { chooseLevel, useSettings } from './store'
import styles from './Settings.module.css'

export function QualityChoice() {
  const { quality, activeQuality } = useSettings()
  const choose = (value: Quality) => {
    audio.play('ui-click')
    chooseLevel(value)
  }
  const autoNote = quality === 'auto'
    ? `Adjusts to keep the game smooth. Using ${LEVEL_NAMES[activeQuality]} now.`
    : 'Adjusts to keep the game smooth.'
  const options: { value: Quality; name: string; note: string }[] = [
    { value: 'auto', name: 'Auto', note: autoNote },
    ...LEVELS.map((value) => ({ value, name: LEVEL_NAMES[value], note: LEVEL_NOTES[value] })),
  ]
  return (
    <fieldset className={styles.group}>
      <legend>Graphics</legend>
      <p className={styles.advice}>{HEAT_NOTE}</p>
      {options.map(({ value, name, note }) => (
        <Fragment key={value}>
          <label className={styles.option}>
            <input
              type="radio"
              name="quality"
              checked={quality === value}
              onChange={() => choose(value)}
              onClick={() => { if (quality === value) choose(value) }} // which is no change
              onKeyDown={(event) => {
                if (event.key !== ' ' || event.repeat || quality !== value) return
                event.preventDefault() // not every browser makes a click of it where the level is chosen already
                choose(value)
              }}
            />
            <span>
              <span className={styles.name}>{name}</span>
              <span className={styles.note}>{note}</span>
            </span>
          </label>
          <ReloadNote level={value} chosen={quality === value} />
        </Fragment>
      ))}
    </fieldset>
  )
}
