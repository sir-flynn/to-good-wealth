import type { ReactNode } from 'react'
import { Opened } from '../table/Opened'
import type { Box } from '../table/places'
import type { Laid } from '../table/usePlaces'
import styles from './Newspaper.module.css'

const COLUMN = 520
const TOP = 108 // its cover hides the headline it came from

/** One column under the corner it came from, where there is room for more than that. Elsewhere it lies where every opened thing does. */
function columnIn({ places: { form }, width, height }: Laid): Box | undefined {
  const right = width - (width < 1024 ? 26 : 42)
  return form === 'laptop' ? [right - COLUMN, TOP, right, Math.min(TOP + 640, height - 36)] : undefined
}

interface Props { title: string; /** How long it lasts, or how it ended. */ clock: string; sign?: ReactNode; /** What is in the papers. */ story: string; onClose: () => void; children: ReactNode }

/** The paper opened: the headline, the story and what it means, in one column of news. */
export function Newspaper({ title, clock, sign, story, onClose, children }: Props) {
  return (
    <Opened title={title} closes="Close the paper" at={columnIn} onClose={onClose}>
      <div className={styles.column}>
        <p className={styles.clock}>{sign}{clock}</p>
        <p className={styles.story}>{story}</p>
        {children}
      </div>
    </Opened>
  )
}

export const Rules = ({ rules }: { rules: string[] }) => <ul className={styles.rules}>{rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
