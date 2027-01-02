import type { GameState, Player, Suit } from '../../net/protocol'
import text from '../common/text.module.css'
import { nameOf, verdictOf } from '../logic/court'
import styles from './Court.module.css'

/** How a case ended and why: every fact with the side it helped, the chance they came to, and what the judge made of it. */
export function CaseStory({ suit, state, me }: { suit: Suit; state: GameState; me: Player }) {
  const verdict = verdictOf(suit, state, me)
  if (!verdict || !suit.outcome) return null
  const { fromId, toId, outcome: { facts, line } } = suit
  const side = (which: 'from' | 'to') => {
    const id = which === 'from' ? fromId : toId
    return id === me.id ? 'you' : nameOf(state, id)
  }
  return (
    <>
      <p className={text.body}>{line}</p>
      {facts.length > 0 && (
        <dl className={styles.facts}>
          {facts.map(({ keptBy, text: fact, helps }) => (
            <div key={keptBy}>
              <dt>{keptBy === 'everybody' ? 'Everybody knew' : `Only ${side(keptBy)} knew`}. It helped {side(helps)}.</dt>
              <dd>{fact}</dd>
            </div>
          ))}
        </dl>
      )}
      {verdict.odds && <p className={text.quiet}>{verdict.odds}</p>}
      <p className={text.note}>{[verdict.money, verdict.name].filter(Boolean).join(' ')}</p>
    </>
  )
}
