import { useSettings } from '../settings/store'
import { Ambience, type Layers } from './ambience'
import { Effects, type PlayOptions } from './effects'
import { Graph } from './graph'
import { Library } from './library'
import { Music } from './music'
import type { Playlist } from './playlists'
import { busLevels } from './volumes'

const WARM = [
  'ui-click', 'ui-confirm', 'ui-cancel', 'ui-panel-open', 'ui-panel-close', 'dice-pickup', 'dice-shake', 'dice-roll-one',
  'dice-roll-two', 'car-step', 'card-in', 'sting-turn',
]

const ASK_AGAIN_MS = 1000
/** After several refusals in a row it asks less and less often, and at the longest this far apart. */
const ASK_RARELY_MS = 60_000
const PATIENCE = 8

/** The parts that need an AudioContext. */
interface Desk { graph: Graph; effects: Effects; ambience: Ambience; music: Music }

/** Browsers keep sound off until the first tap, so the desk is built then; music and background asked for earlier wait. */
export class Engine {
  private readonly library = new Library()
  private desk: Desk | null = null
  private playlist: Playlist | null = null
  private layers: Layers = {}
  private asking = 0
  private refusals = 0

  /** Call from a tap or key press; harmless on every one, and it also recovers after iOS interrupts for a call. */
  unlock() {
    if (this.desk) {
      if (!this.desk.graph.isOn) this.wake()
      this.desk.music.bless()
      return
    }
    if (typeof AudioContext === 'undefined') return
    const graph = new Graph(busLevels(useSettings.getState()))
    const desk: Desk = {
      graph,
      effects: new Effects(graph, this.library),
      ambience: new Ambience(graph, this.library),
      music: new Music(graph, this.library),
    }
    this.desk = desk
    graph.context.addEventListener('statechange', () => {
      if (graph.context.state === 'suspended') this.askAgain()
      else if (graph.isOn) this.refusals = 0
    })
    this.start()
    desk.music.bless()
    this.applyLevels()
    useSettings.subscribe(() => this.applyLevels())
    void this.library.ready.then(() => {
      desk.effects.warm(WARM)
      desk.music.want(this.playlist, false)
      desk.ambience.set(this.layers)
    })
  }

  play(id: string, options?: PlayOptions) {
    if (this.desk?.graph.isOn) void this.desk.effects.play(id, options)
  }

  /** The game has gone somewhere else, and its sounds do not follow. Music and background carry on. */
  hush() {
    this.desk?.effects.hush()
  }

  setMusic(playlist: Playlist | null, whenever = false) {
    this.playlist = playlist
    this.desk?.music.want(playlist, whenever)
  }

  nextTrack() {
    this.desk?.music.skip()
  }

  setAmbience(layers: Layers) {
    this.layers = layers
    this.desk?.ambience.set(layers)
  }

  /** Everything stops while the tab is hidden and carries on where it was afterwards. */
  sleep() {
    this.desk?.music.setPaused(true)
    this.desk?.graph.context.suspend().catch(() => undefined) // likewise
  }

  wake() {
    if (document.hidden || !this.desk) return
    this.start()
    this.desk.music.setPaused(false)
  }

  private start() {
    this.desk?.graph.start().catch(() => {
      this.refusals++
      this.askAgain()
    }) // also refused if the page goes before it has started
  }

  /**
   * A busy computer can be too slow to open its sound device. The browser then refuses, or says that it is running and suspends itself
   * seconds later, and never tries again by itself. The player has pressed once, and that lasts, so no other press is needed.
   */
  private askAgain() {
    clearTimeout(this.asking)
    this.asking = window.setTimeout(() => {
      if (!document.hidden && !this.desk?.graph.isOn) this.start()
    }, Math.min(ASK_AGAIN_MS * 2 ** Math.max(0, this.refusals - PATIENCE), ASK_RARELY_MS))
  }

  private applyLevels() {
    if (!this.desk) return
    const levels = busLevels(useSettings.getState())
    this.desk.graph.setLevels(levels)
    this.desk.music.setAudible(levels.master * levels.music > 0)
    this.desk.ambience.setAudible(levels.master * levels.ambience > 0)
  }
}
