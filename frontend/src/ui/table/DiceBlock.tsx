import { type ReactNode, useId } from 'react'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from './DiceBlock.module.css'

interface Props {
  /** How many dice may be thrown, the usual number first. More than one makes it a choice. */
  choices: number[]
  busy: boolean
  /** Why nobody can roll yet, such as a case to answer first. It is in the name of the dice, and in sight beside what has to be settled. */
  shut?: string | null
  /** The dice lie beside the words, where there is no height for them above. An upright phone never has any. */
  flat?: boolean
  onRoll: (dice: number) => void
  /** What may be done in place of a roll. */
  children?: ReactNode
}

const words = (dice: number) => (dice === 1 ? 'Roll the die' : 'Roll the dice')

/** The dice on their block, where a turn begins. */
export function DiceBlock({ choices, busy, shut, flat, onRoll, children }: Props) {
  const choosing = choices.length > 1
  const why = useId()
  return (
    <>
      {children}
      {shut && <p id={why} className={text.hidden}>{shut}</p>}
      <div className={styles.block} data-choosing={choosing || undefined} data-flat={flat || undefined}>
        {choices.map((dice) => (
          <Button key={dice} primary={!choosing && !shut} cue="dice-shake" className={styles.roll} disabled={busy && !shut} aria-disabled={shut ? true : undefined} aria-describedby={shut ? why : undefined} onClick={() => onRoll(dice)}>
            <Die />{choosing ? `Roll ${dice}` : words(dice)}
          </Button>
        ))}
      </div>
    </>
  )
}

const Die = () => (
  <svg data-die className={styles.die} viewBox="0 0 84 84" aria-hidden="true">
    <path d="M6 26 L24 6 H78 L60 26Z" fill="#fff" />
    <path d="M60 26 L78 6 V58 L60 78Z" fill="#cdb9d0" />
    <path d="M6 26H60V78H6Z" fill="#f4e9ef" />
    <path d="M14 38a5 5 0 1 0 10 0a5 5 0 1 0-10 0M42 38a5 5 0 1 0 10 0a5 5 0 1 0-10 0M28 52a5 5 0 1 0 10 0a5 5 0 1 0-10 0M14 66a5 5 0 1 0 10 0a5 5 0 1 0-10 0M42 66a5 5 0 1 0 10 0a5 5 0 1 0-10 0" fill="#2e1a47" />
  </svg>
)
