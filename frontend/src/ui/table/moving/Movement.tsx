import { Component, createRef } from 'react'
import type { ThingName } from '../../logic/things'
import { KEY } from '../faces/keyShape'
import { motion } from '../motion'
import { AFTER_ANOTHER, TIMES } from '../times'
import { copyOf, endAll, fadeIn, type Frame, isCalm, LANDS, listen, play, putAll, putLast, send, stillGiven, towards } from './play'
import { deal, opens, turns } from './sheets'

export interface Shown {
  /** The card that is out, or nothing. */
  card: string
  /** The thing that a card goes into, once its answer was yes. */
  into?: string
  /** What it was about becomes a key. */
  asKey?: boolean
  /** The player has said yes to it. */
  taken: boolean
  /** It has been put away for a while, and goes down and not aside. */
  away: boolean
  turnId: string
  ring: string
  won: boolean
  /** How many stamps are in the passport. */
  stamps: number
  /** The last roll. */
  roll: number
  /** The things that they own something in, and whether that roll has ended in a fresh start, which takes it once the piece stands. */
  holds: ThingName[]
  broke: boolean
  /** Where things lie, and every slip. When neither this nor any of the others has changed, nothing is looked at. */
  lies: string
}

type Copy = ReturnType<typeof copyOf>
interface Was { /** Its face, as a slip makes the rest of it higher. */ box: DOMRect; /** All of it, with its slip. */ whole: Copy; slip: Copy | null; words: string; figure: Old | null }
interface Before { things: Map<string, Was>; seats: Map<string, string>; card: Copy | null; line: Copy | null; dice: Copy[] }

const DOWN = 90
const SLIP = '[data-slip]'
const gone: Frame = { transform: 'none', opacity: 1 }
const STAMPED: Frame[] = [{ transform: 'scale(1.7)', opacity: 0 }, { opacity: 1, offset: 0.2 }, gone]

/** Slid down, so that no more of it shows than its top. */
const isLow = ({ dataset: { lies } }: HTMLElement) => lies === 'low' || lies === 'bare'

const faceOf = (place: HTMLElement) => place.querySelector('[data-face]')!.getBoundingClientRect()

/** Something made for the occasion, to be put over the table. */
function made(box: { left: number; top: number; width: number; height: number }, style: Partial<CSSStyleDeclaration> = {}) {
  const copy = document.createElement('div')
  copy.dataset.copy = ''
  copy.ariaHidden = 'true'
  Object.assign(copy.style, { position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, pointerEvents: 'none', ...style })
  return copy
}

/** Has a copy stand in the very place on a thing that it was taken from, which hangs from the foot. */
function putBack({ copy, box }: Copy, place: DOMRect) {
  Object.assign(copy.style, { position: 'absolute', left: `${box.left - place.left}px`, top: 'auto', bottom: `${place.bottom - box.bottom}px` })
  return copy
}

interface Old { copy: HTMLElement; left: number; top: number }

/** A figure as it stands, to lie in its place on the same thing. */
function oldOf(figure: HTMLElement): Old {
  const { copy } = copyOf(figure)
  delete copy.dataset.figure
  return { copy, left: figure.offsetLeft, top: figure.offsetTop }
}

/** A figure seems to say what it did until the slip that explains it has come: the old one lies over it. Its own words are never touched, as they are not ours. */
export function holdBack(figure: HTMLElement, { copy, left, top }: Old, delay: number) {
  if (figure.textContent === copy.textContent) return
  Object.assign(copy.style, { position: 'absolute', left: `${left}px`, top: `${top}px` })
  putLast(copy, figure.parentElement!)
  send(copy, [{ opacity: 1 }, { opacity: 1 }], TIMES.slip, delay)
  play(figure, [{ opacity: 0 }, { opacity: 0 }], TIMES.slip, { delay })
}

/**
 * Everything that moves as the game goes on. It draws nothing and nothing waits for it: each change is there at once, and this moves what has
 * changed from where it was. So it can be fetched late, and a press that ends it loses nothing.
 */
export class Movement extends Component<Shown> {
  /** What has gone lies under the card and the things, as it comes first in the page. */
  private under = createRef<HTMLDivElement>()
  private before: { shown: Shown; was: Before | null } | null = null
  private stop = () => {}

  componentDidMount() {
    const stop = listen()
    Object.assign(motion, { opens, turns })
    this.stop = () => { stop(); motion.opens = motion.turns = undefined }
  }

  componentWillUnmount() { this.stop() }

  getSnapshotBeforeUpdate(shown: Shown) {
    const names = Object.keys(this.props) as (keyof Shown)[]
    if (this.before || document.hidden || names.every((name) => name === 'into' || name === 'asKey' || name === 'holds' || this.props[name] === shown[name])) return null
    endAll() // what the last change began is over, so that nothing piles up
    this.before = { shown, was: this.look(shown) }
    queueMicrotask(() => { this.move(); putAll() }) // a card on a phone is measured first, and its table laid again for it
    return null
  }

  componentDidUpdate() {} // React asks for it beside the other

  private get table() { return this.under.current!.parentElement! }

  /** The card that is dealt, or small. */
  private card() { return this.table.querySelector<HTMLElement>('#current-move [data-card]') }

  private look(shown: Shown): Before {
    const { card, turnId, roll, ring, won, lies } = this.props
    const things = new Map<string, Was>()
    const calm = isCalm()
    if (!calm && (shown.lies !== lies || shown.ring !== ring || shown.won !== won)) for (const place of this.table.querySelectorAll<HTMLElement>('[data-thing]')) {
      const slip = place.querySelector<HTMLElement>(SLIP)
      const figure = place.querySelector<HTMLElement>('[data-figure]')
      const box = faceOf(place)
      things.set(place.dataset.thing!, { box, whole: copyOf(place.firstElementChild as HTMLElement), slip: slip && copyOf(slip), words: slip?.textContent ?? '', figure: figure && oldOf(figure) })
    }
    const all = (what: string) => [...this.table.querySelectorAll<HTMLElement>(what)]
    const out = shown.card !== card && shown.card ? this.card() : null
    return {
      things,
      seats: new Map(all('[data-seat]').map((seat) => [seat.dataset.seat!, seat.querySelector(SLIP)?.textContent ?? ''])),
      card: out && copyOf(out),
      line: !calm && shown.turnId !== turnId ? all('[data-turn]').map(copyOf)[0] ?? null : null,
      dice: !calm && shown.roll !== roll ? all('[data-die]').map(copyOf) : [],
    }
  }

  /** One thing after another, in the way the eye goes: the answer, what goes, what comes, and then what is new. */
  private move() {
    const { shown, was } = this.before!
    this.before = null
    if (!was || !this.under.current || document.hidden) return
    const now = this.props
    const wait = stillGiven()
    const next = now.card !== shown.card && now.card ? this.card() : null
    const goes = was.card
    if (goes) this.goes(goes, shown, wait)
    const small = goes && !next ? this.card() : null
    if (small?.querySelector('[data-paper]')) play(small, [{ opacity: 0 }, { opacity: 1 }], TIMES.fade, { delay: isCalm() ? 0 : wait + AFTER_ANOTHER })
    const at = goes ? wait + AFTER_ANOTHER : next ? 0 : wait
    if (next) deal(next, at)
    if (isCalm()) {
      if (now.ring !== shown.ring) for (const place of this.table.querySelectorAll<HTMLElement>('[data-thing]')) fadeIn(place, TIMES.newTable)
      return
    }
    const stamps = now.card === shown.card && now.taken && !shown.taken ? [...this.table.querySelectorAll<HTMLElement>('[data-card] [data-stamped]')] : []
    for (const stamp of stamps) play(stamp, STAMPED, TIMES.stamp, { delay: wait, easing: LANDS })
    if (now.stamps > shown.stamps && !stamps.length) this.stamps(next ? at + TIMES.dealt : goes ? wait + TIMES.gone : 0)
    for (const die of was.dice) this.thrown(die)
    if (was.line) this.passes(was.line)
    const key = next && this.table.querySelector<SVGElement>('[data-wanted] [data-face] svg')
    if (key) play(key, [{ transform: 'none' }, { transform: 'translateY(-8px)' }], TIMES.slide, { delay: at + TIMES.dealt })
    if (next) this.paid(next, at + TIMES.dealt)
    if (!was.things.size) return
    const out = shown.ring === 'inner' && now.ring === 'outer'
    const welcome = this.table.querySelector('[data-lying]') // which has come by itself
    const lost = now.broke ? shown.holds.filter((name) => !now.holds.includes(name)) : []
    const settled = out ? this.leaves(was, next || welcome ? at + TIMES.dealt : 0) : this.slides(was, next ? at : wait, lost, next ? at + TIMES.dealt : wait) // they come up again as a card goes
    this.slips(was, lost.length ? settled : next ? at + TIMES.dealt : settled)
    if (now.won && !shown.won) {
      const picture = this.table.querySelector<HTMLElement>('[data-thing="dream"]')
      if (picture) play(picture, [{ transform: 'none' }, { transform: 'translateY(-16px)', offset: 0.5 }, { transform: 'none' }], TIMES.lift, { delay: next ? at + TIMES.dealt : 0 })
    }
  }

  /** Into its thing when the answer was yes, down when it was only put away, and otherwise off the right edge. */
  private goes(card: Copy, { into, taken, asKey }: Shown, delay: number) {
    const { box } = card
    const thing = taken && into ? this.table.querySelector(`[data-thing="${into}"]`)?.getBoundingClientRect() : null
    const copy = card.put(thing ? this.under.current! : this.table) // behind what it goes into, and else over all that comes in its place
    if (isCalm()) return send(copy, [{ opacity: 1 }, { opacity: 0 }], TIMES.fade)
    if (!thing) return send(copy, [{ transform: 'none' }, { transform: this.props.away ? `translateY(${innerHeight - box.top + 20}px)` : `translateX(${innerWidth - box.left + 30}px)` }], TIMES.gone, delay)
    send(copy, [gone, { opacity: 1, offset: 0.75 }, { transform: towards(box, thing, 0.14), opacity: 0 }], TIMES.gone, delay)
    if (!asKey) return
    const at = { left: box.left + box.width / 2 - 30, top: box.top + box.height / 2 - 56, width: 60, height: 112 }
    const turned = made(at)
    turned.innerHTML = `<svg viewBox="0 0 60 112">${KEY}</svg>`
    putLast(turned, this.table)
    send(turned, [{ transform: 'scale(1.6)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.85 }, { transform: towards(at, thing, 0.7), opacity: 0 }], TIMES.gone, delay)
  }

  /** Things that are not needed slide down and come up again, and the others go to where they lie now. What a fresh start has `lost` goes off the table, and an empty one comes in its place. Returns when they have. */
  private slides(was: Before, delay: number, lost: string[], after: number): number {
    let moved = false
    for (const name of lost) {
      const old = was.things.get(name)
      if (old) send(old.whole.put(this.under.current!), [{ transform: 'none' }, { transform: `translateX(${innerWidth - old.box.left + 30}px)` }], TIMES.gone, after)
    }
    const here = new Set<string>()
    const places = [...this.table.querySelectorAll<HTMLElement>('[data-thing]')]
    for (const place of places) {
      const old = was.things.get(place.dataset.thing!)
      here.add(place.dataset.thing!)
      if (!old || lost.includes(place.dataset.thing!)) { this.rises(place, TIMES.slide, old ? after + TIMES.gone : delay); continue }
      const box = faceOf(place)
      const [x, y] = [old.box.left - box.left, old.box.top - box.top]
      if (!x && !y) continue
      moved = true
      if (isLow(place)) { // its top is another picture, so the whole of it goes down and that stays
        const copy = old.whole.put(this.under.current!)
        send(copy, [gone, { opacity: 1, offset: 0.75 }, { transform: `translate(${-x}px, ${box.top - old.box.top}px)`, opacity: 0 }], TIMES.slide, delay)
        play(place, [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], TIMES.slide, { delay })
      } else play(place, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], TIMES.slide, { delay })
    }
    if (places.length) for (const [name, { whole }] of was.things) if (!here.has(name) && !lost.includes(name)) send(whole.put(this.under.current!), [{ transform: 'none', opacity: 1 }, { transform: `translateY(${DOWN}px)`, opacity: 0 }], TIMES.slide, delay)
    return lost.length ? after + TIMES.gone + TIMES.slide : moved ? delay + TIMES.slide : delay
  }

  private rises(place: HTMLElement, ms: number, delay: number) {
    play(place, [{ transform: `translateY(${DOWN}px)`, opacity: 0 }, { opacity: 1, offset: 0.5 }, gone], ms, { delay })
  }

  /** Out of The Grind: the keys go into the book, the picture to the front, and a plate is laid down. Returns when there is room for news. */
  private leaves(was: Before, delay: number): number {
    const [book, keys] = [was.things.get('book'), was.things.get('keys')]
    const laid = delay + TIMES.keysIn + TIMES.pause
    if (book && keys) send(keys.whole.put(this.under.current!), [gone, { opacity: 1, offset: 0.9 }, { transform: towards(keys.whole.box, book.box, 0.5), opacity: 0 }], TIMES.keysIn, delay)
    for (const place of this.table.querySelectorAll<HTMLElement>('[data-thing]')) {
      const old = was.things.get(place.dataset.thing!)
      const box = faceOf(place)
      if (old && place.dataset.thing === 'dream') place.style.zIndex = '1' // over what makes way for it
      if (old) play(place, [{ transform: `translate(${old.box.left - box.left}px, ${old.box.top - box.top}px)` }, { transform: 'none' }], TIMES.toFront, { delay: laid, after: () => { place.style.zIndex = '' } })
      else this.rises(place, TIMES.laid, laid + TIMES.toFront + 20)
    }
    return laid + TIMES.dealt // news may come as the plate does, so that all of it is over in time
  }

  /** What has run its time sinks into its thing. What is new rises from behind it, one after another, and the figure changes as it stops. */
  private slips(was: Before, delay: number) {
    let next = delay
    const rise = (slip: HTMLElement, far: number) => {
      play(slip, [{ transform: `translateY(${far}px)` }, { transform: 'none' }], TIMES.slip, { delay: next })
      next += TIMES.nextSlip
    }
    for (const place of this.table.querySelectorAll<HTMLElement>('[data-thing]')) {
      const old = was.things.get(place.dataset.thing!)
      if (!old) continue
      const slip = place.querySelector<HTMLElement>(SLIP)
      if ((slip?.textContent ?? '') === old.words || isLow(place)) continue // what it had went down with it
      const button = place.firstElementChild as HTMLElement
      if (old.slip && !slip) {
        const sinks = putBack(old.slip, old.box)
        putLast(sinks, button)
        sinks.style.zIndex = '-1' // behind the face
        send(sinks, [{ transform: 'none' }, { transform: `translateY(${old.slip.box.height}px)` }], TIMES.filed, delay)
      }
      if (!slip) continue
      const figure = place.querySelector<HTMLElement>('[data-figure]')
      if (figure && old.figure) holdBack(figure, old.figure, next)
      rise(slip, slip.getBoundingClientRect().height)
    }
    for (const seat of this.table.querySelectorAll<HTMLElement>('[data-seat]')) {
      const slip = seat.querySelector<HTMLElement>(SLIP)
      if (slip && slip.textContent !== was.seats.get(seat.dataset.seat!)) rise(slip, -slip.getBoundingClientRect().height)
    }
  }

  /** One that no card shows comes down on the passport itself, which then says one more. */
  private stamps(delay: number) {
    const face = this.table.querySelector('[data-thing="passport"] [data-face]')?.getBoundingClientRect()
    if (!face) return
    const size = Math.min(face.width, face.height, 72) - 8
    const print = made({ left: face.left + (face.width - size) / 2, top: face.top + (face.height - size) / 2, width: size, height: size })
    const ring = document.createElement('div')
    Object.assign(ring.style, { boxSizing: 'border-box', height: '100%', border: '4px double var(--plaster)', borderRadius: '50%' })
    print.append(ring)
    putLast(print, this.table)
    play(ring, STAMPED, TIMES.stamp, { delay, easing: LANDS })
    send(print, [{ opacity: 1 }, { opacity: 0 }], TIMES.fade, delay + TIMES.stamp)
  }

  /** The line under whoever plays goes along the place cards to the next. */
  private passes(line: Copy) {
    const to = this.table.querySelector<HTMLElement>('[data-turn]')
    if (!to) return
    const box = to.getBoundingClientRect()
    send(line.put(this.table), [{ transform: 'none' }, { transform: `translate(${box.left - line.box.left}px, ${box.top - line.box.top}px)` }], TIMES.turn)
    play(to, [{ opacity: 0 }, { opacity: 0 }], TIMES.turn)
  }

  /** Off its block and up to the board, where the real ones fall. */
  private thrown(die: Copy) {
    const { box } = die
    send(die.put(this.table), [gone, { opacity: 1, offset: 0.6 }, { transform: `translate(${innerWidth * 0.45 - box.left}px, ${innerHeight * 0.35 - box.top}px) rotate(-220deg) scale(0.4)`, opacity: 0 }], TIMES.die)
  }

  /** The largest sums of a pay slip, each on a strip of its own, go into the book. */
  private paid(card: HTMLElement, delay: number) {
    const book = this.table.querySelector('[data-thing="book"]')?.getBoundingClientRect()
    if (!book) return
    ;[...card.querySelectorAll<HTMLElement>('[data-pays] dd')].slice(0, 4).forEach((sum, i) => {
      const { right, top } = sum.getBoundingClientRect()
      const from = { left: right - 96, top, width: 96, height: 28 }
      const strip = made(from, { padding: '4px 8px', background: 'var(--slip)', color: 'var(--ink)', font: '600 14px/20px var(--albert)', textAlign: 'right' })
      strip.textContent = sum.textContent
      putLast(strip, this.table)
      send(strip, [{ transform: 'none', opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.9 }, { transform: towards(from, book, 0.8), opacity: 0 }], TIMES.strip, delay + i * TIMES.nextStrip)
    })
  }

  render() { return <div ref={this.under} style={{ display: 'contents' }} data-under aria-hidden="true" /> }
}
