import { useState } from 'react'
import { boxText, settle, typed } from '../logic/amounts'
import { Button } from './Button'
import styles from './QuantityStepper.module.css'

const LONG = 7 // letters, past which a figure has to be smaller to show whole

interface Props {
  label: string
  value: number
  max: number
  step?: number
  /** Smallest amount, and the grid every amount sits on. */
  unit?: number
  onChange: (value: number) => void
}

/** An amount to nudge or type. While it is being typed the box shows just that, even nothing, and the amount follows as near as it can. */
export function QuantityStepper({ label, value, max, unit = 1, step = unit, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = boxText(draft, value, unit, max)
  const set = (next: number) => {
    setDraft(null)
    onChange(settle(next, unit, max))
  }
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <Button className={styles.nudge} cue="ui-tick" aria-label="Fewer" disabled={value <= unit} onClick={() => set(value - step)}>−</Button>
      <input
        className={`${styles.input} ${shown.length > LONG ? styles.long : ''}`}
        inputMode="numeric"
        aria-label={label}
        value={shown}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const text = typed(event.target.value)
          setDraft(text)
          onChange(settle(text, unit, max))
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') setDraft(null)
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          event.preventDefault()
          set(value + (event.key === 'ArrowUp' ? step : -step))
        }}
      />
      <Button className={styles.nudge} cue="ui-tick" aria-label="More" disabled={value >= max} onClick={() => set(value === unit && step > unit ? step : value + step)}>+</Button>
      <Button className={styles.max} cue="ui-tick" disabled={value >= max} onClick={() => set(max)}>Max</Button>
    </div>
  )
}
