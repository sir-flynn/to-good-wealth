import type { GameState, Pause } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { pausedWords } from '../logic/pause'
import { Stage } from '../turn/Stage'
import { useCountdown } from '../turn/useCountdown'

/** In place of the move, which is still there afterwards. */
export function Paused({ state, pause, myId }: { state: GameState; pause: Pause; myId: string }) {
  const send = useGame((game) => game.send)
  const seconds = useCountdown(pause.until, Infinity)
  return (
    <Stage
      title="The game is paused"
      actions={<ButtonRow><Button primary cue="ui-confirm" onClick={() => send({ type: 'resume' })}>Resume the game</Button></ButtonRow>}
    >
      <p className={text.body}>{pausedWords(state, pause, myId, seconds)}</p>
    </Stage>
  )
}
