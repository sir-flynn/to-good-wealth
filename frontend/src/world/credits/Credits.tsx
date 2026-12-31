import type { ReactNode } from 'react'
import type { Credit } from '../maps/catalogue'
import styles from './Credits.module.css'
import { EXTRACT, NO_BACKING, linksBeside, wordsOf } from './words'

const Away = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>

/**
 * Who made the maps, in the words they ask for, each with the way to its source and its licence. Give it `creditsFor(place)`. It brings no
 * frame or title of its own. Keep adverts and sponsors away from it, and logos out of it: nobody named here backs the game.
 */
export function Credits({ credits, extract = EXTRACT }: { credits: Credit[]; extract?: string | null }) {
  if (!credits.length) return null
  return (
    <div className={styles.credits}>
      <ul className={styles.list}>
        {credits.map((credit) => (
          <li key={credit.title}>
            <p>{wordsOf(credit).map(({ text, href }, i) => (href ? <Away key={i} href={href}>{text}</Away> : text))}</p>
            <p className={styles.beside}>{linksBeside(credit).map(({ text, href }) => <Away key={href} href={href}>{text}</Away>)}</p>
          </li>
        ))}
      </ul>
      {extract && <p><Away href={extract}>Download the OpenStreetMap data behind these maps</Away></p>}
      <p>{NO_BACKING}</p>
    </div>
  )
}
