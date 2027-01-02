import type { ReactNode } from 'react'
import type { LetterStamp } from '../../net/protocol'
import { Explain } from '../common/Explain'
import type { Fact } from '../common/FactList'
import { referenceOf, STAMPED } from '../logic/letters'
import { MINISTRY } from '../logic/tax'
import styles from './Letter.module.css'
import { Ring, Stamp } from './Seal'

interface Props {
  to: string
  title: string
  body: string
  sums?: Fact[]
  stamp?: LetterStamp
  /** Under a heading of its own, unless it is the only thing there. */
  heading?: 'h1' | 'h3'
  /** Somebody else who writes, on paper without a seal or a number. */
  from?: string
  /** As it lies on the table. */
  className?: string
  /** What else belongs to its words. */
  children?: ReactNode
}

/** A letter on white paper, folded once. One from the Ministry is drawn from its words and figures alone, so a false one looks exactly as official. */
export function Letter({ to, title, body, sums = [], stamp, heading: Heading = 'h3', from, className = '', children }: Props) {
  return (
    <article className={`${styles.letter} ${className}`} data-stamped={stamp} data-on="paper" aria-label={`Letter: ${title}`}>
      <header className={styles.top} data-part="top">
        {from ? <p className={styles.head}><strong>{from}</strong></p> : (
          <div className={styles.head}>
            <Ring className={styles.seal} />
            <p><strong>{MINISTRY}</strong> <span>Department of Things You Meant to Open</span></p>
          </div>
        )}
        <dl className={styles.reference}>
          <div><dt>To</dt> <dd><bdi>{to}</bdi></dd></div>
          {!from && <div><dt>Our reference</dt> <dd>{referenceOf(title)}</dd></div>}
        </dl>
        <Heading className={styles.title} tabIndex={Heading === 'h1' ? -1 : undefined}>{title}</Heading>
      </header>
      <div className={`${styles.words} ${stamp && sums.length === 0 ? styles.stamped : ''}`} data-part="words">
        <p>{body}</p>
        {children}
        {!from && sums.length === 0 && <Ending />}
      </div>
      {sums.length > 0 && (
        <div className={`${styles.figures} ${stamp ? styles.stamped : ''}`} data-part="sums">
          <table className={styles.sums}>
            <tbody>
              {sums.map(({ label, value, strong, explain }) => (
                <tr key={label} className={strong ? styles.total : undefined}>
                  <th scope="row">{label}{explain && <Explain about={label}>{explain}</Explain>}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!from && <Ending />}
        </div>
      )}
      {stamp && <Stamp className={styles.stamp} label={`Stamped in red: ${STAMPED[stamp].toLowerCase()}`} />}
    </article>
  )
}

const Ending = () => <footer className={styles.ending}>Yours, with every patience,<br />The Ministry</footer>
