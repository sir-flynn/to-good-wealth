import { useLayoutEffect, useRef } from 'react'
import type { GameState } from '../../net/protocol'
import type { OpenPanel } from '../panels'
import { RowLine } from '../rows/RowLine'
import { WorldLine } from '../world/WorldLine'
import styles from './Headlines.module.css'
import { usePlaces } from './usePlaces'

/** What happens to everybody, and a contract abroad, for as long as they last. Each is a line under the corner, or under everybody's place cards on a phone, where it makes way for a card. */
export function Headlines({ state, open, onHeight }: { state: GameState; open: OpenPanel; onHeight: (height: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { places: { at, form }, width } = usePlaces()
  const laptop = form === 'laptop'
  const card = laptop ? at.card : undefined
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => onHeight(element.offsetHeight)
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(element)
    return () => sizes.disconnect()
  }, [onHeight])
  const place = laptop ? { top: 98, right: card ? width - card[0] + 40 : width < 1024 ? 16 : 32, width: 304 } : { top: form === 'upright' ? 52 : 48, left: 0, right: form === 'upright' ? width - at.ways![0] : 0 }
  return <div ref={ref} className={styles.lines} style={place} hidden={!laptop && Boolean(at.card)}><WorldLine state={state} open={open} /><RowLine state={state} open={open} /></div>
}
