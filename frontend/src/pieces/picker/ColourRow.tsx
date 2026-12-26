import { type CSSProperties, useId } from 'react'
import { COLOURS } from '../../net/protocol'
import styles from './ColourRow.module.css'
import { COLOUR_NAMES } from './palette'

interface ColourRowProps { colour: string; taken: readonly string[]; onPick(colour: string): void }

export function ColourRow({ colour, taken, onPick }: ColourRowProps) {
  const name = useId()
  return (
    <div className={styles.colours} role="radiogroup" aria-label="Colour">
      {COLOURS.map((option) => {
        const gone = option !== colour && taken.includes(option)
        const label = gone ? `${COLOUR_NAMES[option]}, taken by another player` : COLOUR_NAMES[option]
        return (
          <label key={option} className={styles.colour} title={label} style={{ '--swatch': option } as CSSProperties}>
            <input
              type="radio"
              name={name}
              className={styles.input}
              aria-label={label}
              checked={option === colour}
              disabled={gone}
              onChange={() => onPick(option)}
            />
            <span className={styles.swatch} aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}
