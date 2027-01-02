import { createContext, type HTMLAttributes, type ReactNode, useContext } from 'react'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import { Page, Pages } from '../table/Pages'
import styles from './Page.module.css'

type Half = HTMLAttributes<HTMLElement>

/** What each of the two pages is, for a phone that shows one at a time, where each has a tab of its own. */
export const HalvesContext = createContext<{ left?: Half; right?: Half }>({})

/** Whether a phone shows either page by itself. */
export const useSplit = () => Boolean(useContext(HalvesContext).left)

/** Two pages of the book. Where there is no room for both they follow one another. With nothing to say, the right one has a picture. */
export function Spread({ left, right, picture }: { left: ReactNode; right?: ReactNode; picture?: IconName }) {
  const halves = useContext(HalvesContext)
  return (
    <div className={styles.spread} data-alone={Boolean(halves.left) || !right || undefined}>
      <Pages>
        <Page {...halves.left}>{left}</Page>
        {right ? <Page {...halves.right}>{right}</Page> : <div className={styles.empty} aria-hidden="true">{picture && <Icon name={picture} size={168} weight={3} />}</div>}
      </Pages>
    </div>
  )
}
