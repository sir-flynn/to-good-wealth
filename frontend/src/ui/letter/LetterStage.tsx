import type { Card, GameState, Player } from '../../net/protocol'
import { CardStage } from '../card/CardStage'
import text from '../common/text.module.css'
import { letterCame } from '../logic/letters'
import { usePapers } from '../table/papers/usePapers'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** A card that is a letter from the Ministry, or that says it is. Only whoever it came to ever sees it, whatever the server has sent this page. */
export function LetterStage(props: Props) {
  const papers = usePapers()
  const { state, me } = props
  const reader = state.players.find(({ id }) => id === state.turnId)
  if (reader && reader.id !== me.id) return <Stage whose={reader}><p className={text.body}>{letterCame(reader.name)}</p></Stage>
  return papers ? <papers.Ministry {...props} /> : <CardStage {...props} />
}
