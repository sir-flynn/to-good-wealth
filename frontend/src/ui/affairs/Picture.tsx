import { type ReactNode, useEffect, useState } from 'react'
import type { Card } from '../../net/protocol'
import styles from './Told.module.css'

type Draw = (card: Card) => ReactNode
let draw: Draw | undefined
const fetched = () => import('./drawEmblem').then((module) => { draw = module.drawEmblem }, () => {}) // a card says all it has to say without one
void fetched()

/** The emblem of a card, beside its title. All of them come by themselves, right after the table, so that no card waits for a picture. */
export function Picture({ card }: { card: Card }) {
  const [, setDrawn] = useState(Boolean(draw))
  useEffect(() => { if (!draw) void fetched().then(() => setDrawn(Boolean(draw))) }, [])
  return <div className={styles.emblem}>{draw?.(card)}</div>
}
