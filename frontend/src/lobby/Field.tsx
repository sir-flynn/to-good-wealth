import { useId, type ComponentProps } from 'react'
import styles from './Field.module.css'

interface Props extends ComponentProps<'input'> {
  label: string
  problem: string | null
}

/** A labelled text field that says what is wrong right beneath itself. */
export function Field({ label, problem, className = '', ...input }: Props) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        className={`${styles.input} ${className}`}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={problem !== null}
        aria-describedby={problem ? `${id}-problem` : undefined}
        {...input}
      />
      {problem && <p id={`${id}-problem`} role="alert" className={styles.problem}>{problem}</p>}
    </div>
  )
}
