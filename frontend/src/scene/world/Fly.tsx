import { type ButtonHTMLAttributes, useId } from 'react'
import { Button } from '../../ui/common/Button'
import { Icon } from '../../ui/common/Icon'
import styles from './Fly.module.css'

/** `open`: it is to be had. `making`: it has been asked for. `ready`: they set off as soon as nothing is in the way. `shut`: not now. */
export type FlyState = 'open' | 'making' | 'ready' | 'shut'

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  state?: FlyState
  /** What it does, in a word or two, and what there is to see or why not now. */
  does?: string
  words: string
}

/** The way from the table to a real place, which looks the same wherever it is offered. */
export function Fly({ state = 'open', does = 'Fly there', words, className = '', ...rest }: Props) {
  return (
    <Button {...rest} cue="ui-confirm" className={`${styles.fly} ${className}`} data-state={state} aria-disabled={state === 'shut' || undefined}>
      <span className={styles.ticket} aria-hidden="true" />
      <Stamp />
      <span className={styles.words}><strong>{does}</strong> <span>{words}</span></span>
      <span className={styles.way} aria-hidden="true"><Icon name="place:airfield" size={22} /></span>
    </Button>
  )
}

/** The globe that stands on the board, in its hoop, with a flight to a pin on it. Its lands are made up, and drawn twice so that it can go round. */
function Stamp() {
  const globe = useId()
  return (
    <svg className={styles.stamp} viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <clipPath id={globe}><circle cx="20" cy="23" r="12" /></clipPath>
      <path fill="var(--plum)" d="M1 1H39V39H1Z" />
      <g clipPath={`url(#${globe})`}>
        <path fill="var(--plaster)" d="M8 11H32V35H8Z" />
        <g className={styles.land} fill="var(--mauve)">{[0, -24].map((x) => <g key={x} transform={`translate(${x})`}><path d="M9 15L18 12L15 21L17 27L12 33L6 21Z" /><path d="M22 19L31 16L34 23L28 32Z" /></g>)}</g>
      </g>
      <path stroke="var(--brass)" d="M5.5 17A15.5 15.5 0 0 0 34.5 29" />
      <path stroke="var(--lamplight)" d="M9 15C12 3 25 2 30 10" />
      <path fill="var(--lamplight)" d="M26 9L34 8L31 16Z" />
    </svg>
  )
}
