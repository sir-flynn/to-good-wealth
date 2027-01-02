import { createContext, type ReactNode, useContext, useEffect, useId } from 'react'
import { Button } from '../common/Button'
import { Mark } from '../table/Slip'
import { Dealt, type DealtCard } from './Dealt'
import styles from './Decision.module.css'
import { useSettled } from './settled'

type Inside = ReactNode | ((close: () => void) => ReactNode)

/** The cards that can be dealt just now, by their names, each as often as it is on the page. */
const there: string[] = []
export const isThere = (name: string) => there.includes(name)

/** What the slips of a thing call the card, by which a press on the thing deals it. */
export const DealtName = createContext('')

interface Props extends Pick<DealtCard, 'form' | 'emblem' | 'figures'> {
  /** Where no `DealtName` says it. */
  name?: string
  title: string
  detail: string
  /** Beside the title. */
  mark?: ReactNode
  /** Names the card that is dealt. */
  sheet: string
  /** What there is to read. Closing the card leaves things as they are. */
  children: Inside
  /** What there is to choose, which stays in view under that. */
  answers?: Inside
}

/** One thing to settle before rolling, as a slip that deals the card of it. Settling it takes the slip away, and the card with it. */
export function Decision({ name, title, detail, mark, sheet, children, answers, ...card }: Props) {
  const made = useId()
  const given = useContext(DealtName)
  const id = name || given || made
  const open = useSettled(({ deal }) => deal === id)
  useEffect(() => () => { if (useSettled.getState().deal === id) useSettled.setState({ deal: '' }) }, [id]) // or the next of its kind would lie open
  useEffect(() => {
    there.push(id)
    return () => { there.splice(there.indexOf(id), 1) }
  }, [id])
  const close = () => useSettled.setState({ deal: '' })
  const inside = (part: Inside) => (typeof part === 'function' ? part(close) : part)
  return (
    <li>
      <Button className={styles.decision} aria-haspopup="dialog" onClick={() => useSettled.setState({ deal: id })}>
        {mark ?? <span className={styles.mark}><Mark /></span>}
        <span className={styles.told}><span className={styles.title}>{title}</span>
        <span className={styles.detail}>{detail}</span></span>
      </Button>
      {open && <Dealt {...card} title={sheet} onClose={close} words={inside(children)} answers={inside(answers)} />}
    </li>
  )
}
