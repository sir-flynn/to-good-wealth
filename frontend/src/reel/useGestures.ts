import { type PointerEvent, useEffect, useRef } from 'react'

const HOLD_MS = 260
const SWIPE_PX = 45
const BACK_SHARE = 0.3

interface Handlers { onNext: () => void; onBack: () => void; onHold: (holding: boolean) => void }

/** Reads a touch as stories do: a tap on the left goes back and anywhere else goes on, and so does a swipe, either across or upwards. */
export function readTouch(from: { x: number; y: number }, to: { x: number; y: number }, width: number): 'next' | 'back' {
  const [across, down] = [to.x - from.x, to.y - from.y]
  const furthest = Math.abs(across) > Math.abs(down) ? across : down
  if (Math.abs(furthest) >= SWIPE_PX) return furthest < 0 ? 'next' : 'back'
  return from.x < width * BACK_SHARE ? 'back' : 'next'
}

/** Taps, swipes and holds on the picture. The cards lie in front of it, so pressing one is never taken for any of these. */
export function useGestures({ onNext, onBack, onHold }: Handlers) {
  const touch = useRef({ x: 0, y: 0, held: false, timer: 0 })

  const letGo = () => {
    clearTimeout(touch.current.timer)
    if (touch.current.held) onHold(false)
  }
  useEffect(() => () => clearTimeout(touch.current.timer), [])

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !event.isPrimary) return
      event.currentTarget.setPointerCapture(event.pointerId)
      clearTimeout(touch.current.timer)
      const timer = window.setTimeout(() => {
        touch.current.held = true
        onHold(true)
      }, HOLD_MS)
      touch.current = { x: event.clientX, y: event.clientY, held: false, timer }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !event.isPrimary) return
      const { x, y, held } = touch.current
      letGo()
      const to = { x: event.clientX, y: event.clientY }
      if (held && Math.hypot(to.x - x, to.y - y) < SWIPE_PX) return
      if (readTouch({ x, y }, to, window.innerWidth) === 'next') onNext()
      else onBack()
    },
    onPointerCancel: letGo,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  }
}
