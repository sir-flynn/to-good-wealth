import type { CameraCoach } from './Coach'
import type { Escort } from './Escort'
import { TOWN_BAR } from './guide'
import type { Visits } from './visits'

const [TURNS, TILTS, SCROLLS] = [0.005, 0.004, 0.0012]
/** Radians a second while an arrow key is held, round and up, and how fast the plus and minus come closer. */
const KEYS: Record<string, readonly [round: number, above: number, closer: number]> = {
  ArrowLeft: [-0.9, 0, 0], ArrowRight: [0.9, 0, 0], ArrowUp: [0, 0.6, 0], ArrowDown: [0, -0.6, 0],
  '+': [0, 0, -0.9], '=': [0, 0, -0.9], '-': [0, 0, 0.9], _: [0, 0, 0.9],
}
/** What a key means something to already. */
const ANSWERS = 'input, textarea, select, [contenteditable], [role="tablist"], [role="region"][tabindex]'

interface Moves {
  visits: Pick<Visits, 'trip'>
  flight: Pick<CameraCoach, 'stage' | 'turn'>
  escort: Pick<Escort, 'touched' | 'end'>
  /** Takes them to their own town. */
  visitMine(): void
  /** They have asked for less motion. */
  still(): boolean
}

/** A hand on the picture, or a key: the camera makes way, or looks round for somebody who asked to be there. */
export function takeHands(canvas: HTMLElement, { visits, flight, escort, visitMine, still }: Moves) {
  const stop = new AbortController()
  const { signal } = stop
  const fingers = new Map<number, { x: number; y: number }>()
  const held = new Set<string>()
  /** The first finger came down while they were being told to pinch. */
  let invited = false
  const looksRound = () => visits.trip?.why === 'asked'
  const apart = () => { const [a, b] = [...fingers.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }

  canvas.addEventListener('pointerdown', ({ pointerId, clientX: x, clientY: y }) => {
    if (!fingers.size) invited = flight.stage === 'pausing'
    fingers.set(pointerId, { x, y })
    if (invited && fingers.size > 1) {
      invited = false
      visitMine()
    } else escort.touched(still())
  }, { signal })
  addEventListener('pointermove', ({ pointerId, clientX: x, clientY: y }) => {
    const was = fingers.get(pointerId)
    if (!was) return
    const before = apart()
    fingers.set(pointerId, { x, y })
    if (!looksRound()) return
    if (fingers.size > 1) flight.turn(0, 0, before / Math.max(1, apart()))
    else flight.turn((was.x - x) * TURNS, (y - was.y) * TILTS)
  }, { signal })
  for (const name of ['pointerup', 'pointercancel'] as const) addEventListener(name, ({ pointerId }) => { fingers.delete(pointerId) }, { signal })
  canvas.addEventListener('wheel', ({ deltaY }) => {
    if (flight.stage === 'pausing') visitMine()
    else escort.touched(still())
    if (looksRound()) flight.turn(0, 0, Math.exp(deltaY * SCROLLS))
  }, { signal, passive: true })

  addEventListener('keydown', (event) => {
    const { key, repeat, target, ctrlKey, metaKey, altKey } = event
    const on = target instanceof Element ? target : null
    if (looksRound()) {
      if (document.querySelector('dialog[open]')) return
      if (key === 'Escape') return escort.end(still())
      if (!KEYS[key] || on?.closest(ANSWERS) || ctrlKey || metaKey || altKey) return
      event.preventDefault()
      held.add(key)
    } else if (!repeat && !((key === 'Enter' || key === ' ') && on?.closest(`#${TOWN_BAR}`))) escort.touched(still())
  }, { signal })
  addEventListener('keyup', ({ key }) => { held.delete(key) }, { signal })
  // a key that is let go of in another window is never heard of, nor is a plus once its shift has gone
  addEventListener('blur', () => held.clear(), { signal })
  addEventListener('keyup', ({ key }) => { if (key === 'Shift') for (const each of ['+', '_']) held.delete(each) }, { signal })

  return {
    /** Before every picture. Says whether a key is turning it. */
    step(delta: number): boolean {
      if (!looksRound()) held.clear()
      for (const key of held) {
        const [round, above, closer] = KEYS[key]
        flight.turn(round * delta, above * delta, Math.exp(closer * delta))
      }
      return held.size > 0
    },
    stop() { stop.abort() },
  }
}
