import type { Graph } from './graph'
import type { Library } from './library'
import { decode } from './samples'
import { seamless } from './seamless'

export type Layers = Readonly<Record<string, number>>

interface Layer { level: number; gain: GainNode; source?: AudioBufferSourceNode }

const OVERLAP = 2
const FADE = 0.7 // time constant: all but settled after about 2 s
const FADED_MS = 3000

/** Background sound in layers that fade in and out. Only layers in use are kept decoded; they are large. */
export class Ambience {
  private readonly layers = new Map<string, Layer>()
  private wanted: Layers = {}
  private audible = true

  constructor(private readonly graph: Graph, private readonly library: Library) {}

  set(wanted: Layers) {
    this.wanted = wanted
    this.apply()
  }

  /** Nothing is downloaded or decoded while the background volume is at zero. */
  setAudible(audible: boolean) {
    if (audible === this.audible) return
    this.audible = audible
    this.apply()
  }

  private apply() {
    const wanted = this.audible ? this.wanted : {}
    for (const [id, layer] of this.layers) if (!wanted[id]) this.drop(id, layer)
    for (const [id, level] of Object.entries(wanted)) {
      if (level <= 0) continue
      const layer = this.layers.get(id)
      if (layer) this.fade(layer, level)
      else void this.add(id, level)
    }
  }

  private async add(id: string, level: number) {
    const file = this.library.files(id)[0]
    if (!file) return
    const { context, ambience } = this.graph
    const layer: Layer = { level, gain: context.createGain() }
    layer.gain.gain.value = 0
    this.layers.set(id, layer)
    const decoded = await decode(context, file)
    if (!decoded || this.layers.get(id) !== layer) return
    layer.source = context.createBufferSource()
    layer.source.buffer = this.loop(decoded)
    layer.source.loop = true
    layer.source.connect(layer.gain).connect(ambience)
    layer.source.start(0, Math.random() * layer.source.buffer.duration)
    this.fade(layer, layer.level)
  }

  private drop(id: string, layer: Layer) {
    this.layers.delete(id)
    this.fade(layer, 0)
    setTimeout(() => {
      layer.source?.stop()
      layer.gain.disconnect()
    }, FADED_MS)
  }

  private fade(layer: Layer, level: number) {
    layer.level = level
    layer.gain.gain.setTargetAtTime(level, this.graph.context.currentTime, FADE)
  }

  private loop(decoded: AudioBuffer): AudioBuffer {
    const { numberOfChannels, sampleRate, length } = decoded
    const overlap = Math.min(Math.floor(OVERLAP * sampleRate), Math.floor(length / 4))
    const looped = this.graph.context.createBuffer(numberOfChannels, length - overlap, sampleRate)
    for (let channel = 0; channel < numberOfChannels; channel++) {
      looped.copyToChannel(seamless(decoded.getChannelData(channel), overlap), channel)
    }
    return looped
  }
}
