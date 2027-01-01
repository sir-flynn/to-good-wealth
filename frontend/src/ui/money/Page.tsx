import { createContext, type HTMLAttributes, type ReactNode, useContext } from 'react'
import { Explain } from '../common/Explain'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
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
    <div className={styles.spread}>
      <div className={styles.page} {...halves.left}>{left}</div>
      {right ? <div className={styles.page} {...halves.right}>{right}</div> : <div className={`${styles.page} ${styles.empty}`} aria-hidden="true">{picture && <Icon name={picture} size={168} weight={3} />}</div>}
    </div>
  )
}

interface PartProps { title: string; /** What the question mark calls it, where that is not the title. */ about?: string; explain?: string; /** A figure at the end of the heading. */ aside?: ReactNode; /** For whatever leads here, which then takes the focus to it. */ id?: string; children: ReactNode }

/** One part of a page, under a ruled heading. */
export function Part({ title, about = title, explain, aside, id, children }: PartProps) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={styles.part}>
      <div className={styles.heading}>
        <h3>{title}{explain && <Explain about={about}>{explain}</Explain>}</h3>
        {aside && <p className={styles.aside}>{aside}</p>}
      </div>
      {children}
    </section>
  )
}

/** The foot of a page, for how far there is to go. */
export const Band = ({ children }: { children: ReactNode }) => <section className={styles.band}>{children}</section>

/** What has a thing of its own to go to, and until then lies in the book as it always looked. */
export const Guest = ({ picture, children }: { picture: IconName; children: ReactNode }) => <Spread left={<div className={styles.guest} data-on="dusk">{children}</div>} picture={picture} />
