import { lazy, Suspense, useState } from 'react'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { PartBoundary } from '../PartBoundary'
import { pieceInfo } from '../pieces/info'
import { Button } from '../ui/common/Button'
import { Opened } from '../ui/table/Opened'
import { spare } from '../spare'
import { besidePicture } from '../ui/table/besidePicture'
import styles from './PieceRow.module.css'

const PieceThumb = spare('pieces', () => import('./PieceThumb'), 'PieceThumb')
const PiecePicker = lazy(() => import('../pieces/PiecePicker').then((module) => ({ default: module.PiecePicker })))

/** What a player goes round the board as, and the way to something else. */
export function PieceRow({ state, me }: { state: GameState; me: Player }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.piece}>
      <span className={styles.picture}>{!open && <PartBoundary><Suspense><PieceThumb piece={me.piece} colour={me.colour} /></Suspense></PartBoundary>}</span>
      <p className={styles.words}>
        <span className={styles.label}>Your piece and colour</span>
        <span className={styles.name}><span className={styles.swatch} style={{ background: me.colour }} />{pieceInfo[me.piece].name}</span>
      </p>
      <Button className={styles.change} aria-haspopup="dialog" aria-label="Change your piece and colour" onClick={() => setOpen(true)}>Change</Button>
      {open && <PieceSheet state={state} me={me} onClose={() => setOpen(false)} />}
    </div>
  )
}

export function PieceSheet({ state, me, onClose }: { state: GameState; me: Player; onClose: () => void }) {
  const send = useGame((game) => game.send)
  return (
    <Opened title="Your piece and colour" at={besidePicture} closes="Back to your choices" onClose={onClose}>
      <PartBoundary problem="The pieces did not load. Your seat is safe, so reload to choose one.">
        <Suspense fallback={<p role="status">Unpacking the pieces…</p>}>
          <PiecePicker
            piece={me.piece}
            colour={me.colour}
            takenColours={state.players.filter((player) => player.id !== me.id).map((player) => player.colour)}
            onChange={(piece, colour) => send({ type: 'setPiece', piece, colour })}
          />
        </Suspense>
      </PartBoundary>
    </Opened>
  )
}
