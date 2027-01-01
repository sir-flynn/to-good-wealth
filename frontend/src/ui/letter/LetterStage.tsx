import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { AffairActions } from '../affairs/AffairActions'
import { ApproachFacts } from '../approach/ApproachFacts'
import { HardshipNote } from '../card/HardshipNote'
import { WhoseDream } from '../card/WhoseDream'
import { Thanks } from '../landmarks/Thanks'
import text from '../common/text.module.css'
import { SavedNote } from '../craze/SavedNote'
import { verdict } from '../logic/approach'
import { type CardMoves, cardMoves } from '../logic/cardMoves'
import { isFoundOut, letterCame, SEALS_COPIED, sumsOf } from '../logic/letters'
import { choseWords } from '../logic/mending'
import { Answers } from '../table/Answers'
import { Emblem } from '../table/emblems/Emblem'
import { Laid } from '../table/forms/Laid'
import told from '../table/forms/Laid.module.css'
import { PaperCard } from '../table/PaperCard'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'
import { Letter } from './Letter'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** A card that is a letter from the Ministry, or that says it is. Only whoever it came to ever sees it, whatever the server has sent this page. */
export function LetterStage(props: Props) {
  const { card, state, me } = props
  const reader = state.players.find(({ id }) => id === state.turnId)
  if (reader && reader.id !== me.id) return <Stage whose={reader}><p className={text.body}>{letterCame(reader.name)}</p></Stage>
  const moves = cardMoves(card, state, me)
  const answers = moves.finish && <LetterAnswers {...props} moves={moves} finish={moves.finish} />
  return isFoundOut(card) ? <FoundOut {...props} answers={answers} /> : <Sheet {...props} answers={answers} />
}

interface PartProps extends Props { answers: ReactNode }

/** It lies open on the table, with the answers below it. */
function Sheet({ card, state, me, answers }: PartProps) {
  const { title, body, stamp, aside, approach, tax, cost, gain } = card
  const outcome = tax?.outcome
  return (
    <Laid
      above={approach?.check && <ApproachFacts card={card} approach={approach} />}
      below={
        <>
          {aside && !outcome && <p>{aside}</p>}
          {tax && outcome && <p><strong>{choseWords(tax)}</strong> {outcome.text}</p>}
          <SavedNote card={card} legacy={state.legacy} />
          <Thanks card={card} state={state} />
          <HardshipNote state={state} myId={me.id} />
          <WhoseDream card={card} state={state} me={me} />
        </>
      }
      answers={answers}
    >
      <Letter heading="h1" to={me.name} title={title} body={body} stamp={stamp} sums={sumsOf({ return: card.return, cost, gain })} />
    </Laid>
  )
}

/** A false one, once it has been answered: what it was, and what gave it away. */
const FoundOut = ({ card, answers }: PartProps) => (
  <PaperCard
    form="report" title={card.approach?.reveal?.title ?? card.title} emblem={<Emblem name="envelope" square />}
    words={
      <div className={told.told}>
        <p className={text.note}>{verdict(card)}</p>
        <p>{SEALS_COPIED}</p>
        {card.approach && <ApproachFacts card={card} approach={card.approach} />}
      </div>
    }
    answers={answers}
  />
)

/** What can be done with it, or the one way on. */
function LetterAnswers({ card, state, me, act, busy, moves, finish }: Props & { moves: CardMoves; finish: string }) {
  const done = (label: string) => <Answers only busy={busy} answers={[{ label, cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />
  return moves.accept ? <AffairActions card={card} state={state} me={me} act={act} busy={busy}>{done(finish)}</AffairActions> : done('Carry on')
}
