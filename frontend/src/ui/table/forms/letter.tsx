import { CardStage } from '../../card/CardStage'
import { HardshipNote } from '../../card/HardshipNote'
import { WhoseDream } from '../../card/WhoseDream'
import { SavedNote } from '../../craze/SavedNote'
import { Thanks } from '../../landmarks/Thanks'
import { Letter } from '../../letter/Letter'
import { LetterStage } from '../../letter/LetterStage'
import { cardMoves } from '../../logic/cardMoves'
import { LetterOutcome } from '../../relying/LetterOutcome'
import { PricedAnswers } from '../../relying/PricedAnswers'
import { ProblemNote } from '../../relying/ProblemNote'
import { Answers } from '../Answers'
import type { FormProps } from '.'
import { Laid } from './Laid'
import styles from './letter.module.css'

/** A letter from people who count on this player, on paper of their own. The table may hear of it, so the others get the card. */
export function LetterForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  if (card.from) return <LetterStage {...props} />
  if (state.turnId !== me.id || !card.publicity) return <CardStage {...props} />
  const { problem, outcome, costs } = card.publicity
  const { accept, finish } = cardMoves(card, state, me)
  return (
    <Laid
      below={outcome && <LetterOutcome outcome={outcome} />}
      answers={finish && (accept && costs
        ? <PricedAnswers card={card} costs={costs} me={me} act={act} busy={busy} />
        : <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />)}
    >
      <Letter heading="h1" from={problem?.name ?? 'Somebody you know'} to={me.name} title={card.title} body={card.body}>
        <div className={styles.why}><ProblemNote card={card} cash={me.cash} /></div>
        <SavedNote card={card} legacy={state.legacy} />
        <Thanks card={card} state={state} />
        {card.help && <p>{card.help}</p>}
        <HardshipNote state={state} myId={me.id} />
        <WhoseDream card={card} state={state} me={me} />
      </Letter>
    </Laid>
  )
}
