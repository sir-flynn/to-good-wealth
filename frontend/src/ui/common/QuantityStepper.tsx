import { Button } from './Button'
import styles from './QuantityStepper.module.css'

interface Props {
  label: string
  value: number
  max: number
  step?: number
  /** Smallest amount, and the grid every amount sits on. */
  unit?: number
  onChange: (value: number) => void
}

export function QuantityStepper({ label, value, max, unit = 1, step = unit, onChange }: Props) {
  const set = (next: number) => onChange(Math.min(max, Math.max(unit, Math.floor(next / unit) * unit)))
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <Button className={styles.nudge} cue="ui-tick" aria-label="Fewer" disabled={value <= unit} onClick={() => set(value - step)}>−</Button>
      <input
        className={styles.input}
        inputMode="numeric"
        aria-label={label}
        value={value.toLocaleString('en-GB')}
        onChange={(event) => set(Number(event.target.value.replace(/\D/g, '')))}
        onKeyDown={(event) => {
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
