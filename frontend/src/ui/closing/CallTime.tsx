import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { mayCallTime } from '../logic/calling'
import type { ActionSender } from '../turn/useAction'
import styles from './Closing.module.css'

/** Asks the table to agree to have the last lap now, on this player's turn. The last person left goes straight to the end instead. */
export function CallTime({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) {
  const [open, setOpen] = useState(false)
  const may = mayCallTime(state)
  if (!may || me.bot) return null
  const title = may === 'skip' ? 'Go straight to the end' : 'Finish early'
  const call = () => {
    setOpen(false)
    act({ type: 'callTime' })
  }
  return (
    <>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>{title}</Button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <div className={styles.sheet}>
            {may === 'skip' ? (
              <p className={text.body}>Everybody else has gone, so there is nobody to keep waiting. The points are counted as they stand, and you see how it ended.</p>
            ) : (
              <>
                <p className={text.body}>Is it getting late? Nobody has to stay until somebody reaches the flag. If everybody agrees, you finish this round, everybody has one last turn, and then there is a podium as usual.</p>
                <p className={text.quiet}>Anybody may say no, and then you play on. The table can be asked once every five rounds. Bots do whatever you decide.</p>
              </>
            )}
            <ButtonRow>
              <Button primary cue="ui-confirm" disabled={busy} onClick={call}>{may === 'skip' ? 'See how it ends' : 'Ask everybody'}</Button>
              <Button cue="ui-cancel" onClick={() => setOpen(false)}>Play on</Button>
            </ButtonRow>
          </div>
        </Dialog>
      )}
    </>
  )
}
