import { useEffect, useRef } from 'react'
import { Beat } from '../../scene/pace/Beat'
import { PACES } from '../../scene/pace/Pacer'
import { useSettings } from '../../settings/store'
import { pieceInfo } from '../info'
import type { Choice } from './choice'
import styles from './Preview.module.css'
import { fitCanvas, type Studio } from './Studio'

const TURN_PER_MS = 0.0005

export function Preview({ studio, choice }: { studio: Studio | null; choice: Choice }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useSettings((s) => s.reducedMotion)
  const { piece, colour } = choice

  useEffect(() => {
    const target = canvas.current
    if (!target || !studio) return
    const draw = (angle: number) => {
      fitCanvas(target)
      studio.preview(piece, colour, angle, target)
    }
    if (still) {
      const resized = new ResizeObserver(() => draw(0))
      resized.observe(target)
      return () => resized.disconnect()
    }
    const start = performance.now()
    const beat = new Beat()
    let frame = 0
    const turn = (now: number) => {
      if (beat.tick(now, PACES.full) !== null) draw(Math.max(0, now - start) * TURN_PER_MS)
      frame = requestAnimationFrame(turn)
    }
    frame = requestAnimationFrame(turn)
    return () => cancelAnimationFrame(frame)
  }, [studio, piece, colour, still])

  return (
    <div className={styles.preview}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      <p className={styles.name} aria-live="polite">{pieceInfo[piece].name}</p>
    </div>
  )
}
