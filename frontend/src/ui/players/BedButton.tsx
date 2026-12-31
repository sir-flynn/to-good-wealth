import { useState } from 'react'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import styles from './LeaveButton.module.css'

const bringIntoView = (question: HTMLElement | null) => question?.scrollIntoView({ block: 'nearest' })

/** Going while the table plays on, and keeping the place. It needs somebody to stay up: a table that nobody is at stops, and closes after ten minutes. */
export function BedButton({ state, myId }: { state: GameState; myId: string }) {
  const send = useGame((s) => s.send)
  const [asking, setAsking] = useState(false)
  const up = state.players.some(({ id, bot, connected }) => id !== myId && !bot && connected)
  if (!up || state.phase === 'lobby' || state.phase === 'over') return null
  if (!asking) return <Button onClick={() => setAsking(true)}>Go to bed</Button>
  return (
    <div ref={bringIntoView} className={styles.question}>
      <p className={text.body}>We play for you, and you keep your place. You are never made to spend, and you can come back whenever you like, for as long as somebody else is still up. The others may agree to finish early without waking you.</p>
      <Button primary cue="ui-confirm" onClick={() => send({ type: 'goToBed' })}>Good night</Button>
      <Button cue="ui-cancel" onClick={() => setAsking(false)}>Stay up</Button>
    </div>
  )
}
