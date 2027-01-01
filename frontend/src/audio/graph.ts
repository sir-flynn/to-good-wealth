import { SILENCE } from './deck'
import type { BusLevels } from './volumes'

const DUCKED = 0.35
const FADE = 0.05
/** A sound device that has not opened by then may never do so, and would keep every later press waiting for it. */
const OPENS_IN_MS = 5_000

/** A desk that plays to nobody yet, for Chrome and Edge alone, which also say so here. Safari's engine takes it as well, falls silent and is never heard again. */
const unheard = () => ('userAgentData' in navigator ? { sinkId: { type: 'none' } } : {})
type WithSink = AudioContext & { sinkId?: string | object; setSinkId(id: string): Promise<void> }

/** The mixing desk: music passes through a duck, and everything through a limiter so stacked effects cannot clip. */
export class Graph {
  readonly context = new AudioContext({ latencyHint: 'interactive', ...unheard() }) as WithSink
  readonly effects = this.context.createGain()
  readonly ambience = this.context.createGain()
  readonly music = this.context.createGain()
  private readonly duck = this.context.createGain()
  private readonly master = this.context.createGain()
  private duckedUntil = 0
  private opening: Promise<void> | null = null
  private waker: HTMLAudioElement | null = null

  constructor(levels: BusLevels) {
    const limiter = this.context.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.ratio.value = 20
    limiter.attack.value = 0.001
    limiter.release.value = 0.15
    this.music.connect(this.duck).connect(this.master)
    this.ambience.connect(this.master)
    this.effects.connect(this.master)
    this.master.connect(limiter).connect(this.context.destination)
    this.setLevels(levels)
  }

  get isOn() { return this.context.state === 'running' && !this.isUnheard }

  private get isUnheard() { return Boolean(this.context.sinkId) && typeof this.context.sinkId === 'object' }

  /**
   * Chrome has the whole page wait for a desk to open the sound device, for a fifth of a second if nothing has played for a while. It does not
   * wait for a plain player, so one of those wakes the device first, and the desk joins it. That is given up
   * after a while, to be tried again.
   */
  start(): Promise<void> {
    const { context } = this
    if (!this.isUnheard) return context.resume()
    const woken = () => (this.waker ??= new Audio(SILENCE)).play().catch(() => undefined)
    this.opening ??= new Promise<void>((resolve, reject) => {
      const late = setTimeout(reject, OPENS_IN_MS, new Error('The sound device did not open.'))
      woken().then(() => context.setSinkId('')).finally(() => clearTimeout(late)).then(resolve, reject)
    }).finally(() => { this.opening = null })
    return this.opening.then(() => (document.hidden ? undefined : context.resume()))
  }

  setLevels(levels: BusLevels) {
    for (const bus of ['master', 'music', 'ambience', 'effects'] as const) {
      this[bus].gain.setTargetAtTime(levels[bus], this.context.currentTime, FADE)
    }
  }

  /** Lower the music while a musical cue plays; overlapping cues extend the dip. */
  duckFor(seconds: number) {
    const now = this.context.currentTime
    this.duckedUntil = Math.max(this.duckedUntil, now + seconds)
    const { gain } = this.duck
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(DUCKED, now, 0.08)
    gain.setTargetAtTime(1, this.duckedUntil, 0.5)
  }
}
