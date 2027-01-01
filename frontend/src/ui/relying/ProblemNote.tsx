import type { Card } from '../../net/protocol'
import { named } from '../logic/relying'
import styles from './ProblemNote.module.css'

interface Props { card: Card; /** What the player looking at it could pay. */ cash: number }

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

/** Below the story of a letter or a problem: whose it is, how big, and why it came. */
export function ProblemNote({ card: { kind, publicity }, cash }: Props) {
  if (!publicity?.problem || publicity.outcome) return null
  const { problem, costs = [] } = publicity
  return (
    <>
      <p>
        <strong>{named(problem)}.</strong> It came to you because {problem.why}.
      </p>
      {problem.note && <p className={styles.rule}>{problem.note}</p>}
      <p className={styles.rule}>{ruleFor(kind === 'letter' ? 'letter' : 'problem', costs, cash)}</p>
    </>
  )
}
