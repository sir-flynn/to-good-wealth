// All movement on the table goes through here, so that one press ends it, a page in the background starts none, and nothing but transform and opacity moves.
import { useSettings } from '../../../settings/store'
import { TIMES } from '../times'

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
/** For a stamp alone: it gathers speed and lands hard. */
export const LANDS = 'cubic-bezier(0.7, 0, 1, 0.5)'
const UNDER_A_FINGER = 100 // a click may come a moment after the finger has gone

export type Frame = { transform?: string; opacity?: number; offset?: number }
interface Box { left: number; top: number; width: number; height: number }
interface Options { delay?: number; easing?: string; /** When it has ended, or has been ended. */ after?: () => void }

const running = new Map<Animation, { element: HTMLElement | SVGElement; end: () => void }>()

/** With less motion things are faded in or simply there. */
export const isCalm = () => useSettings.getState().reducedMotion

export function play(element: HTMLElement | SVGElement, frames: Frame[], duration: number, { delay = 0, easing = EASE, after }: Options = {}) {
  if (document.hidden) return after?.()
  const animation = element.animate(frames as Keyframe[], { duration, delay, easing, fill: 'both' })
  const end = () => {
    if (!running.delete(animation)) return
    animation.cancel() // or it would go on holding what it moved
    after?.()
  }
  running.set(animation, { element, end })
  animation.onfinish = end
}

/** Ends what moves, but for what `held` is in, which waits under the finger that is on it so that the press lands where it was aimed. */
export function endAll(held?: Node) {
  for (const [animation, { element, end }] of [...running]) {
    if (held && element.contains(held)) animation.pause()
    else end()
  }
}

export const fadeIn = (element: HTMLElement, ms: number = TIMES.fade) => play(element, [{ opacity: 0 }, { opacity: 1 }], ms)

const toPut: (() => void)[] = []

/** Puts everything there at once, after all has been measured, or the page would be laid out again for each. */
export function putAll() {
  for (const put of toPut.splice(0)) put()
}

export const putLast = (copy: Element, into: Element) => { toPut.push(() => into.append(copy)) }

/** A picture of something that is about to go, to be moved in its place. Nobody can press it, find it or hear it. */
export function copyOf(element: HTMLElement | SVGElement): { copy: HTMLElement; box: DOMRect; /** Has it put there, where it stood, by `putAll`. */ put: (into: Element) => HTMLElement } {
  const box = element.getBoundingClientRect()
  const scrolled = [...element.querySelectorAll('*')].map(({ scrollTop }) => scrollTop)
  const drawn = element.cloneNode(true) as HTMLElement
  let copy = drawn
  if (drawn.localName === 'dialog') { // a sheet that has gone is open to nobody who asks
    copy = document.createElement('div')
    for (const { name, value } of drawn.attributes) if (name !== 'open') copy.setAttribute(name, value)
    copy.append(...drawn.childNodes)
  }
  for (const part of [copy, ...copy.querySelectorAll('[id]')]) part.removeAttribute('id')
  copy.dataset.copy = '' // and not `inert`, which says that the whole table is out of reach. A key takes it away before it can lead there
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, { position: 'fixed', inset: 'auto', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', maxWidth: 'none', maxHeight: 'none', pointerEvents: 'none' })
  return {
    copy, box,
    put(into) {
      putLast(copy, into)
      if (scrolled.some(Boolean)) toPut.push(() => {
        const parts = copy.querySelectorAll('*')
        scrolled.forEach((top, i) => { if (top && parts[i]) parts[i].scrollTop = top })
      })
      return copy
    },
  }
}

const middle = ({ left, top, width, height }: Box) => [left + width / 2, top + height / 2] as const

/** The way from one place to another, for what stands at the first and has its middle as its origin. */
export function towards(from: Box, to: Box, scale = 1, more = ''): string {
  const [[x, y], [toX, toY]] = [middle(from), middle(to)]
  return `translate(${toX - x}px, ${toY - y}px) scale(${scale}) ${more}`
}

/** Moves a copy, and takes it away. */
export const send = (copy: HTMLElement, frames: Frame[], duration: number, delay = 0) => play(copy, frames, duration, { delay, after: () => copy.remove() })

/** The last thing that was pressed, where it stood then, and when. */
export let pressed: { on: Element; box: DOMRect; at: number } | null = null

const ON = '[data-thing], [data-seat], button, a, summary'

/** Any press or key ends what moves. Returns how to stop listening. */
export function listen(): () => void {
  let letGo = 0
  const note = (target: EventTarget | null) => {
    const on = target instanceof Element && target.closest(ON)
    if (on) pressed = { on, box: on.getBoundingClientRect(), at: performance.now() }
  }
  const down = ({ target }: PointerEvent) => { clearTimeout(letGo); note(target); endAll(target instanceof Node ? target : undefined) }
  const up = () => { letGo = window.setTimeout(endAll, UNDER_A_FINGER) }
  const key = () => { note(document.activeElement); endAll() }
  const click = ({ target, detail }: MouseEvent) => {
    if (detail === 0) note(target) // from a keyboard or a screen reader
    const answer = target instanceof Element && target.closest<HTMLElement>('[data-card="dealt"] [data-part] .button:not([aria-disabled])')
    if (answer) given(answer)
    clearTimeout(letGo)
    endAll()
  }
  const hide = () => { if (document.hidden) endAll() }
  const all = { capture: true, passive: true }
  addEventListener('pointerdown', down, all)
  addEventListener('pointerup', up, all)
  addEventListener('pointercancel', up, all)
  addEventListener('keydown', key, all)
  addEventListener('click', click, all)
  document.addEventListener('visibilitychange', hide)
  return () => {
    clearTimeout(letGo)
    endAll()
    removeEventListener('pointerdown', down, all)
    removeEventListener('pointerup', up, all)
    removeEventListener('pointercancel', up, all)
    removeEventListener('keydown', key, all)
    removeEventListener('click', click, all)
    document.removeEventListener('visibilitychange', hide)
  }
}

let givenAt = -Infinity

/** The answer that was chosen is filled for a moment, with less motion too. */
function given(answer: HTMLElement) {
  givenAt = performance.now()
  answer.dataset.given = ''
  setTimeout(() => { delete answer.dataset.given }, TIMES.answer)
}

/** How much longer the chosen answer is to be seen, before anything else happens. */
export const stillGiven = () => Math.max(0, givenAt + TIMES.answer - performance.now())
