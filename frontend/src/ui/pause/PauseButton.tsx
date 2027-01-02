import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'

/** Asks for a pause, then gets out of the way of the answer. */
export function PauseButton({ state, myId, onAsked }: { state: GameState; myId: string; onAsked: () => void }) {
  const send = useGame((game) => game.send)
  const { pause, players } = state
  const others = players.some(({ id, bot, connected }) => id !== myId && !bot && connected)
  const ask = (type: 'pause' | 'resume') => () => {
    send({ type })
    onAsked()
  }
  if (pause?.on) return <Button onClick={ask('resume')}>Resume the game</Button>
  return (
    <>
      <Button disabled={pause?.agreed.includes(myId)} onClick={ask('pause')}>Pause the game</Button>
      {others && <p className={text.quiet}>It pauses once everybody here agrees.</p>}
    </>
  )
}
