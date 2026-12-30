import type { LetterStamp } from '../../net/protocol'
import { Explain } from '../common/Explain'
import type { Fact } from '../common/FactList'
import { referenceOf, STAMPED } from '../logic/letters'
import { MINISTRY } from '../logic/tax'
import styles from './Letter.module.css'
import { Seal } from './Seal'

interface Props { to: string; title: string; body: string; sums?: Fact[]; stamp?: LetterStamp; /** Under a heading of its own, unless it is the only thing there. */ heading?: 'h2' | 'h3' }

/** A letter on the Ministry's paper. It is drawn from its words and figures alone, so a false one looks exactly as official. */
export function Letter({ to, title, body, sums = [], stamp, heading: Heading = 'h3' }: Props) {
  return (
    <article className={styles.letter} aria-label={`Letter: ${title}`}>
      <header className={styles.head}>
        <Seal className={styles.seal} />
        <p><strong>{MINISTRY}</strong> <span>Department of Things You Meant to Open</span></p>
      </header>
      <dl className={styles.reference}>
        <div><dt>To</dt> <dd>{to}</dd></div>
        <div><dt>Our reference</dt> <dd>{referenceOf(title)}</dd></div>
        <div className={styles.yours}><dt>Yours</dt> <dd>probably in a drawer</dd></div>
      </dl>
      <Heading className={styles.title}>{title}</Heading>
      <p>{body}</p>
      {sums.length > 0 && (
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
      )}
      <footer className={stamp ? styles.stamped : undefined}>
        <p>Yours, with every patience,<br />The Ministry</p>
        {stamp && <Seal variant="stamp" className={styles.stamp} label={`Stamped in red: ${STAMPED[stamp].toLowerCase()}`} />}
      </footer>
    </article>
  )
}
