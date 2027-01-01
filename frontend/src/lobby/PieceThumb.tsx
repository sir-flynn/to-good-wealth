import { useEffect, useRef } from 'react'
import type { PieceId } from '../net/protocol'
import { fitCanvas } from '../pieces/picker/Studio'
import { useStudio } from '../pieces/picker/useStudio'
import styles from './PieceRow.module.css'

/** A small picture of a piece. It brings three.js, so it is fetched by itself. */
export function PieceThumb({ piece, colour }: { piece: PieceId; colour: string }) {
  const studio = useStudio()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!studio || !canvas.current) return
    fitCanvas(canvas.current)
    studio.thumbnail(piece, colour, canvas.current)
  }, [studio, piece, colour])
  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
}
