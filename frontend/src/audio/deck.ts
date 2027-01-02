import type { Graph } from './graph'
import { fileUrl } from './manifest'

/** A tenth of a second of nothing, for unlocking the element on iOS and waking the sound device. */
export const SILENCE = `data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAAC${'AgI'.repeat(355)}`

/** One streamed music player. Two of them make a crossfade. */
export class Deck {
  readonly element = new Audio()
  private readonly gain: GainNode
  private stopping = 0
  private blessed = false

  constructor(private readonly graph: Graph) {
    const { context, music } = graph
    this.gain = context.createGain()
    this.gain.gain.value = 0
    context.createMediaElementSource(this.element).connect(this.gain).connect(music)
  }

  /** iOS only lets an element play later if it has played once during a tap. Repeat on each tap; it stops once it has worked. */
  bless() {
    if (this.blessed) return
    this.element.src ||= SILENCE
    this.play()
  }

  play() {
    this.element.play().then(() => (this.blessed = true), () => undefined)
  }

  start(file: string, seconds: number) {
    clearTimeout(this.stopping)
    this.element.src = fileUrl(file)
    this.play()
    this.ramp(1, seconds)
  }

  fadeOut(seconds: number) {
    this.ramp(0, seconds)
    clearTimeout(this.stopping)
    this.stopping = window.setTimeout(() => this.element.pause(), seconds * 1000 + 100)
  }

  /** Seconds left, or Infinity until the length is known. */
  get remaining() {
    const { duration, currentTime } = this.element
    return Number.isFinite(duration) ? duration - currentTime : Infinity
  }

  private ramp(level: number, seconds: number) {
    const now = this.graph.context.currentTime
    const { gain } = this.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(level, now + seconds)
  }
}
