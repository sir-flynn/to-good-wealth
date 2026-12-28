import { money } from '../../net/money'
import type { Card } from '../../net/protocol'
import { aboutThem } from '../logic/aboutThem'
import { named } from '../logic/relying'
import styles from './ProblemNote.module.css'
import { Size } from './Size'

interface Props { card: Card; /** What the player looking at it could pay. */ cash: number; /** The player it came to, when it is not this one. */ watching?: string }

const NO_LOANS = 'There are no loans out here.'
const RULES = {
  letter: 'It may be true or not. A true one that you leave comes back bigger.',
  problem: 'The words say what is right here. Paying the most is not always it.',
}

/** What to go by. Reading is no help to somebody with only one answer left, so they are told what would be. */
function ruleFor(kind: 'letter' | 'problem', costs: number[], cash: number): string {
  const payable = costs.filter((cost) => cost <= Math.max(0, cash)).length
  if (kind === 'problem' && payable === 1) return `You can only pay for one of these. ${NO_LOANS} Cash kept back buys you a choice next time.`
  return payable < costs.length ? `${RULES[kind]} ${NO_LOANS}` : RULES[kind]
}

/** Below the story of a letter or a problem: whose it is, how big, and why it came. An onlooker also sees what could be answered. */
export function ProblemNote({ card: { kind, publicity }, cash, watching }: Props) {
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
      {!watching && <p className={styles.rule}>{ruleFor(kind === 'letter' ? 'letter' : 'problem', costs, cash)}</p>}
      {watching && (
        <ul className={styles.answers} aria-label="What they can answer">
          {answers.map((label, i) => <li key={label}><span>{label}</span><span>{costs[i] ? money(costs[i]) : 'Free'}</span></li>)}
        </ul>
      )}
    </>
  )
}
