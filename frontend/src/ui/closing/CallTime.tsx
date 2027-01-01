import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { mayCallTime } from '../logic/calling'
import { Opened } from '../table/Opened'
import type { Box } from '../table/places'
import type { Laid } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import styles from './CallTime.module.css'

const [WIDE, HIGH] = [560, 320]
/** As large as its few words, in the middle of a window that has the room. */
const small = ({ places: { form, sheet }, width, height }: Laid): Box | undefined =>
  form === 'laptop' ? [(width - WIDE) / 2, Math.max(sheet[1], (height - HIGH) / 2), (width + WIDE) / 2, Math.min(sheet[3], Math.max(sheet[1], (height - HIGH) / 2) + HIGH)] : undefined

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
        <Opened
          title={title} at={small} onClose={() => setOpen(false)} closes="Play on"
          more={<Button primary cue="ui-confirm" className={styles.ask} disabled={busy} onClick={call}>{may === 'skip' ? 'See how it ends' : 'Ask everybody'}</Button>}
        >
          <div className={styles.words}>
            {may === 'skip' ? (
              <p>Everybody else has gone, so there is nobody to keep waiting. The points are counted as they stand, and you see how it ended.</p>
            ) : (
              <>
                <p>Is it getting late? Nobody has to stay until somebody reaches the flag. If everybody agrees, you finish this round, everybody has one last turn, and then there is a podium as usual.</p>
                <p className={text.quiet}>Anybody may say no, and then you play on. The table can be asked once every five rounds. Bots do whatever you decide.</p>
              </>
            )}
          </div>
        </Opened>
      )}
    </>
  )
}
