import { type PointerEvent, useEffect, useRef } from 'react'

const HOLD_MS = 260
const SWIPE_PX = 45
const BACK_SHARE = 0.3

interface Handlers {
  onNext: () => void
  onBack: () => void
  onHold: (holding: boolean) => void
  /** What a tap does, where it does not go on or back. */
  onTap?: () => void
}

interface Point { x: number; y: number }

/** Which way a swipe goes, or null for a tap. Upwards is on, as it is across to the left. */
export function readSwipe(from: Point, to: Point): 'next' | 'back' | null {
  const [across, down] = [to.x - from.x, to.y - from.y]
  const furthest = Math.abs(across) > Math.abs(down) ? across : down
  if (Math.abs(furthest) < SWIPE_PX) return null
  return furthest < 0 ? 'next' : 'back'
}

/** A tap on the left goes back, as in stories, and anywhere else goes on. */
export const readTap = ({ x }: Point, width: number) => (x < width * BACK_SHARE ? 'back' : 'next')

/** Taps, swipes and holds on something itself. What lies in front of it, or inside it, keeps its own. */
export function useGestures({ onNext, onBack, onHold, onTap }: Handlers) {
  const touch = useRef({ x: 0, y: 0, down: false, held: false, timer: 0 })

  const letGo = () => {
    clearTimeout(touch.current.timer)
    touch.current.down = false
    if (touch.current.held) onHold(false)
  }
  useEffect(() => () => clearTimeout(touch.current.timer), [])

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest(event.currentTarget.dataset.live ? 'button, section' : 'button')) return
      event.currentTarget.setPointerCapture(event.pointerId)
      clearTimeout(touch.current.timer)
      const timer = window.setTimeout(() => {
        touch.current.held = true
        onHold(true)
      }, HOLD_MS)
      touch.current = { x: event.clientX, y: event.clientY, down: true, held: false, timer }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !event.isPrimary || !touch.current.down) return
      const { x, y, held } = touch.current
      letGo()
      const to = { x: event.clientX, y: event.clientY }
      const swipe = readSwipe({ x, y }, to)
      if (!swipe && held) return
      if (!swipe && onTap) return onTap()
      if ((swipe ?? readTap({ x, y }, window.innerWidth)) === 'next') onNext()
      else onBack()
    },
    onPointerCancel: letGo,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  }
}
