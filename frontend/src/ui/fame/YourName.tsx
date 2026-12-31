import type { NameId, Standing } from '../../net/protocol'
import { Column } from '../common/Column'
import text from '../common/text.module.css'
import { NAMES } from '../logic/standing'
import styles from './YourName.module.css'

const ORDER: NameId[] = ['doubted', 'known', 'trusted']
const EARNED = 'It goes up when you do work properly, mend what matters, give something away or do right by people. It goes down when you ignore a true letter or lose in court. Each full 10 above 40 brings you 5 points, up to 30. Under 30 it costs you 5.'

/** What people call somebody, out of the three things they might, and what that does for them and against them. */
export const YourName = ({ standing: { name, lines } }: { standing: Standing }) => (
  <Column title={`Your name: ${NAMES[name].toLowerCase()}`} explain={EARNED}>
    <ol className={styles.ladder}>
      {ORDER.map((id) => <li key={id} aria-current={id === name || undefined}>{NAMES[id]}</li>)}
    </ol>
    {lines.map((line) => <p key={line} className={text.body}>{line}</p>)}
  </Column>
)
