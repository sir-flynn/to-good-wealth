import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { flights, knows } from '../logic/hobby'
import type { ActionSender } from '../turn/useAction'
import styles from './FlyButton.module.css'

/** For somebody who learnt to fly: once, any visit on the board in place of a roll. */
export function FlyButton({ state, me, act, busy, closed }: ActionSender & { state: GameState; me: Player; /** While there is a case to answer. */ closed: boolean }) {
  const [open, setOpen] = useState(false)
  if (me.ring !== 'outer' || !knows(me, 'wings')) return null
  return (
    <>
      <Button aria-haspopup="dialog" aria-disabled={closed || undefined} onClick={() => setOpen(true)}>Fly somewhere</Button>
      {open && (
        <Dialog title="Where to?" onClose={() => setOpen(false)}>
          <p className={text.body}>You can do this once, in place of a roll. Paydays you fly over are not paid. It is a landing like any other, so whatever was coming to you may be waiting there.</p>
          <div className={styles.choices}>
            {flights(state, me).map(({ pos, label, detail }) => (
              <AnswerButton key={pos} label={label} detail={detail} short={0} busy={busy} onClick={() => act({ type: 'fly', option: pos })} />
            ))}
          </div>
        </Dialog>
      )}
    </>
  )
}
