import type { GameState, Player } from '../../net/protocol'
import { useDreamInView } from '../card/useDreamInView'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { forTheBuyer, forTheRest, type Fact } from '../logic/dreamNews'
import { dreamOf } from '../logic/progress'
import styles from './DreamNews.module.css'

interface Props { state: GameState; me: Player; buyer: Player; busy: boolean; onCarryOn: () => void }

const Facts = ({ facts }: { facts: Fact[] }) => (
  <ul className={styles.facts}>
    {facts.map(({ figure, words }) => (
      <li key={words}><span className={`${text.figure} ${styles.figure}`}>{figure}</span><span>{words}</span></li>
    ))}
  </ul>
)

/** A dream has been won, and the goal changes for everybody. */
export function DreamNews({ state, me, buyer, busy, onCarryOn }: Props) {
  useDreamInView(state.card, state)
  const mine = buyer.id === me.id
  const dream = dreamOf(state, buyer)?.name
  return (
    <>
      <header className={styles.won}>
        <div>
          <h2 className={text.title}>{mine ? 'You won your dream' : `${buyer.name} won their dream`}</h2>
          <p>{mine ? `${dream} is yours.` : dream}</p>
        </div>
        <span className={styles.icon}><Icon name="kind:dream" size={36} /></span>
      </header>
      <p className={styles.goal}>{mine ? 'Now finish with the most points.' : 'The game goes on. Most points wins.'}</p>
      <Facts facts={mine ? forTheBuyer(state, me) : forTheRest(state, me, buyer)} />
      <ButtonRow><Button primary cue="ui-confirm" disabled={busy} onClick={onCarryOn}>Carry on</Button></ButtonRow>
    </>
  )
}
