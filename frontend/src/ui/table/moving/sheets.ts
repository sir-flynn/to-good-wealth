import { TIMES } from '../times'
import { copyOf, endAll, fadeIn, isCalm, play, pressed, putAll, send, towards } from './play'

const JUST_NOW = 1500 // a sheet may have to be fetched
const LEAST = 0.08

/** From the side where the board is, a little turned, as a hand lays it down. */
export function deal(card: HTMLElement, delay = 0) {
  if (isCalm()) return fadeIn(card)
  const { left, top, width, height } = card.getBoundingClientRect()
  const [x, y] = [innerWidth * 0.4 - left - width / 2, innerHeight * 0.3 - top - height / 2]
  const far = Math.hypot(x, y) || 1
  play(card, [{ transform: `translate(${(24 * x) / far}px, ${(24 * y) / far}px) rotate(${x < -width / 2 ? -2 : 2}deg)`, opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'none', opacity: 1 }], TIMES.dealt, { delay })
}

/** A thing grows from where it lies into its sheet, and goes back into it. A card that was asked for is dealt as any other. */
export function opens(sheet: HTMLElement): () => void {
  endAll() // also a sheet that this one takes the place of
  const from = pressed && performance.now() - pressed.at < JUST_NOW ? pressed : null
  const dealt = !sheet.dataset.look
  const to = sheet.getBoundingClientRect()
  /** As large as what was pressed, and over it. */
  const small = (box: DOMRect, whole: DOMRect) => towards(whole, box, Math.max(LEAST, Math.min(box.width / whole.width, box.height / whole.height)))
  if (dealt) deal(sheet)
  else if (isCalm() || !from) fadeIn(sheet)
  else play(sheet, [{ transform: small(from.box, to), opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], TIMES.opens)
  return () => {
    if (document.hidden) return
    endAll()
    const { box, put } = copyOf(sheet)
    const back = from?.on.isConnected ? from.on.getBoundingClientRect() : from?.box
    const copy = put(document.body)
    putAll()
    const calm = isCalm() || (!dealt && !from)
    if (calm) return send(copy, [{ opacity: 1 }, { opacity: 0 }], TIMES.fade)
    if (dealt) return send(copy, [{ transform: 'none' }, { transform: `translateX(${innerWidth - box.left + 30}px)` }], TIMES.gone)
    send(copy, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: small(back!, box), opacity: 0 }], TIMES.closes)
  }
}

/** The lower half of a card folds over from its upper edge. */
export function turns() {
  const half = [...document.querySelectorAll<HTMLElement>('#current-move [data-card] [data-part]')].at(-1)
  if (isCalm() || !half) return
  half.style.transformOrigin = 'top'
  play(half, [{ transform: 'perspective(900px) rotateX(-75deg)', opacity: 0.4 }, { transform: 'perspective(900px) rotateX(0)', opacity: 1 }], TIMES.turned, { after: () => { half.style.transformOrigin = '' } })
}
