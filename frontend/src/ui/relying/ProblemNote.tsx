import { money } from '../../net/money'
import type { Card } from '../../net/protocol'
import { aboutThem } from '../logic/aboutThem'
import { named } from '../logic/relying'
import styles from './ProblemNote.module.css'
import { Size } from './Size'

interface Props { card: Card; /** The player it came to, when it is not this one. */ watching?: string }

const RULES = {
  letter: 'It may be true, or there may be nothing in it. A true one that you leave comes back after your dream, and bigger.',
  problem: 'The words say what is right here. Paying the most is not always it.',
}

/** Below the story of a letter or a problem: whose it is, how big, and why it came. An onlooker also sees what could be answered. */
export function ProblemNote({ card: { kind, publicity }, watching }: Props) {
  if (!publicity?.problem || publicity.outcome) return null
  const { problem, answers, costs = [] } = publicity
  const why = `It came to you because ${problem.why}.`
  return (
    <>
      <p className={styles.from}>
        <span className={styles.size}><Size size={problem.size} /></span>
        <strong>{named(problem)}.</strong> {watching ? aboutThem(why, watching) : why}
      </p>
      {problem.note && <p className={styles.rule}>{problem.note}</p>}
      {!watching && <p className={styles.rule}>{RULES[kind === 'letter' ? 'letter' : 'problem']}</p>}
      {watching && (
        <ul className={styles.answers} aria-label="What they can answer">
          {answers.map((label, i) => <li key={label}><span>{label}</span><span>{costs[i] ? money(costs[i]) : 'Free'}</span></li>)}
        </ul>
      )}
    </>
  )
}
