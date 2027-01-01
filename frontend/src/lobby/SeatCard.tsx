import { useId, useLayoutEffect, useRef, useState } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { pieceInfo } from '../pieces/info'
import { Button } from '../ui/common/Button'
import { DreamPicture } from './dreams/DreamPicture'
import { RemoveQuestion } from './RemoveQuestion'
import styles from './SeatCard.module.css'
import { seatWords } from './seatWords'
import { seatOf } from './starting'

interface Props {
  state: GameState
  player: Player
  /** From 0. It hangs under the place card of that seat. */
  seat: number
  isMe: boolean
  onClose: () => void
  onChange: () => void
  onRemove: (() => void) | undefined
}

/** A place card, opened: what somebody is saving for and goes round as, and for the host the way to let them go. */
export function SeatCard({ state, player, seat, isMe, onClose, onChange, onRemove }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [asking, setAsking] = useState(false)
  const dream = state.dreams.find((one) => one.id === player.dreamId)

  // a layout effect, so that it closes while still in the page and the browser gives the focus back
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    audio.play('ui-panel-open')
    return () => dialog?.close()
  }, [])

  const close = () => {
    audio.play('ui-panel-close')
    onClose()
  }

  return (
    <dialog
      ref={ref}
      className={styles.card}
      style={{ '--seat': seat, borderTopColor: player.colour } as React.CSSProperties}
      data-on="paper"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => { if (event.target === ref.current) close() }}
    >
      <div className={styles.in}>
        <h2 id={id} tabIndex={-1} autoFocus className={styles.name}>{player.name}</h2>
        <p className={styles.words}>{seatWords(player, seatOf(player, state.hostId), isMe)}</p>
        {dream && (
          <>
            <div className={styles.picture}><DreamPicture dreamId={dream.id} /></div>
            <p><span className={styles.label}>Saving for </span><strong>{dream.name}</strong></p>
          </>
        )}
        <p><span className={styles.label}>Goes round as </span><strong>{pieceInfo[player.piece].name}</strong></p>
        {onRemove && asking ? <RemoveQuestion name={player.name} onKeep={() => setAsking(false)} onRemove={onRemove} /> : (
          <div className={styles.ways}>
            {isMe && <Button onClick={onChange}>Change your piece</Button>}
            {onRemove && <Button onClick={() => (player.bot ? onRemove() : setAsking(true))}>Remove {player.bot ? 'this bot' : 'them'}</Button>}
            <Button cue="ui-panel-close" onClick={onClose}>Close</Button>
          </div>
        )}
      </div>
    </dialog>
  )
}
