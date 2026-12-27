import type { Graph } from './graph'
import type { Library } from './library'
import { Samples } from './samples'
import { Variations } from './variations'
import { Voices } from './voices'

export interface PlayOptions { gain?: number; rate?: number }

const TOO_LATE_MS = 600 // an effect that arrives after its moment is worse than none
const QUICK_FADE = 0.1
const HUSH_FADE = 0.5
const STING_TOO_LATE_MS = 1500

const ofTheGame = (id: string) => !id.startsWith('ui-')

/** One-shot sounds: effects, and the musical stings that push the music down while they play. */
export class Effects {
  private readonly samples: Samples
  private readonly variations = new Variations()
  private readonly voices = new Voices(10, 2)
  private hushes = 0

  constructor(private readonly graph: Graph, private readonly library: Library) {
    this.samples = new Samples(graph.context)
  }

  async play(id: string, { gain = 1, rate = 1 }: PlayOptions = {}) {
    const files = this.library.files(id)
    if (!files.length) return
    const sting = id.startsWith('sting-')
    const asked = performance.now()
    const { hushes } = this
    const buffer = await this.samples.get(files[this.variations.pick(id, files.length)])
    if (!buffer || performance.now() - asked > (sting ? STING_TOO_LATE_MS : TOO_LATE_MS)) return
    if (hushes !== this.hushes && ofTheGame(id)) return
    this.start(id, buffer, gain, rate, sting)
  }

  /** Fades out what the game is sounding, and drops what it was about to. The interface keeps its clicks. */
  hush() {
    this.hushes++
    this.voices.endAll(ofTheGame, HUSH_FADE)
  }

  /** Have files ready before they are first needed. */
  warm(ids: readonly string[]) {
    for (const id of ids) for (const file of this.library.files(id)) void this.samples.get(file)
  }

  private start(id: string, buffer: AudioBuffer, gain: number, rate: number, sting: boolean) {
    const { context, effects } = this.graph
    const source = context.createBufferSource()
    const level = context.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    level.gain.value = gain
    source.connect(level).connect(effects)
    const stop = (seconds = QUICK_FADE) => {
      level.gain.setTargetAtTime(0, context.currentTime, seconds / 5)
      source.stop(context.currentTime + seconds)
    }
    const finished = this.voices.add(sting ? 'sting' : id, stop, sting ? 1 : undefined)
    source.onended = () => {
      finished()
      level.disconnect()
    }
    source.start()
    if (sting) this.graph.duckFor(buffer.duration * 0.85)
  }
}
