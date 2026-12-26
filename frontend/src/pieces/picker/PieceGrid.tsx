import { useEffect, useId, useRef } from 'react'
import { type PieceId, PIECES } from '../../net/protocol'
import { type PieceGroup, pieceInfo } from '../info'
import type { Choice } from './choice'
import styles from './PieceGrid.module.css'
import { fitCanvas, type Studio } from './Studio'

const GROUPS: readonly { id: PieceGroup; title: string }[] = [
  { id: 'road', title: 'On the road' },
  { id: 'water', title: 'On the water' },
  { id: 'air', title: 'In the air' },
  { id: 'keepsake', title: 'Keepsakes' },
]
/** Few enough that a change of colour never drops a frame. */
const PER_FRAME = 3

interface PieceGridProps { studio: Studio | null; choice: Choice; onPick(piece: PieceId): void }

export function PieceGrid({ studio, choice, onPick }: PieceGridProps) {
  const id = useId()
  const pictures = useRef(new Map<PieceId, HTMLCanvasElement>())
  const { colour } = choice

  useEffect(() => {
    if (!studio) return
    const waiting = [...PIECES]
    let frame = 0
    const develop = () => {
      for (const piece of waiting.splice(0, PER_FRAME)) {
        const target = pictures.current.get(piece)
        if (!target) continue
        fitCanvas(target)
        studio.thumbnail(piece, colour, target)
      }
      if (waiting.length) frame = requestAnimationFrame(develop)
    }
    frame = requestAnimationFrame(develop)
    return () => cancelAnimationFrame(frame)
  }, [studio, colour])

  return (
    <div className={styles.groups} role="radiogroup" aria-label="Playing piece">
      {GROUPS.map((group) => (
        <div key={group.id} className={styles.group} role="group" aria-labelledby={`${id}-${group.id}`}>
          <p id={`${id}-${group.id}`} className={styles.title}>{group.title}</p>
          <div className={styles.cells}>
            {PIECES.filter((piece) => pieceInfo[piece].group === group.id).map((piece) => (
              <label key={piece} className={styles.cell} title={pieceInfo[piece].name}>
                <input
                  type="radio"
                  name={`${id}-piece`}
                  className={styles.input}
                  aria-label={pieceInfo[piece].name}
                  checked={piece === choice.piece}
                  onChange={() => onPick(piece)}
                />
                {studio
                  ? <canvas ref={(node) => { if (node) pictures.current.set(piece, node); else pictures.current.delete(piece) }} className={styles.picture} aria-hidden="true" />
                  : <span className={styles.fallback} aria-hidden="true">{pieceInfo[piece].name}</span>}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
