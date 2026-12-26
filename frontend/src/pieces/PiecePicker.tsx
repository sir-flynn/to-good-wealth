import { useState } from 'react'
import { audio } from '../audio'
import type { PieceId } from '../net/protocol'
import { pieceInfo } from './info'
import { type Choice, recall, sameChoice, surprise } from './picker/choice'
import { ColourRow } from './picker/ColourRow'
import { PieceGrid } from './picker/PieceGrid'
import { Preview } from './picker/Preview'
import { useChoice } from './picker/useChoice'
import { useStudio } from './picker/useStudio'
import styles from './PiecePicker.module.css'

interface PiecePickerProps {
  piece: PieceId
  colour: string
  /** Colours held by the other players. */
  takenColours: readonly string[]
  onChange(piece: PieceId, colour: string): void
}

export function PiecePicker({ piece, colour, takenColours, onChange }: PiecePickerProps) {
  const studio = useStudio()
  const { shown, choose } = useChoice({ piece, colour }, onChange)
  const [last, setLast] = useState(recall)

  const pick = (next: Choice, cue = 'ui-click') => {
    audio.play(cue)
    setLast(null)
    choose(next)
  }
  // Last time's colour may have gone to someone else; the piece is still on offer.
  const usual = last && { ...last, colour: takenColours.includes(last.colour) ? shown.colour : last.colour }

  return (
    <div className={styles.picker}>
      <div className={styles.layout}>
        <div className={styles.chosen}>
          <Preview studio={studio} choice={shown} />
          <div className={styles.actions}>
            {usual && !sameChoice(usual, shown) && (
              <button type="button" className="button" onClick={() => pick(usual, 'ui-confirm')}>
                Your last piece: {pieceInfo[usual.piece].name}
              </button>
            )}
            <button type="button" className="button" onClick={() => pick(surprise(shown, takenColours), 'ui-confirm')}>Surprise me</button>
          </div>
        </div>
        <ColourRow colour={shown.colour} taken={takenColours} onPick={(next) => pick({ ...shown, colour: next })} />
        <PieceGrid studio={studio} choice={shown} onPick={(next) => pick({ ...shown, piece: next })} />
      </div>
    </div>
  )
}
