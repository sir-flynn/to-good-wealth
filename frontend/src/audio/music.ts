import { Deck } from './deck'
import type { Graph } from './graph'
import type { Library } from './library'
import { useNowPlaying } from './nowPlaying'
import { draw, tracksOf, type Playlist } from './playlists'

const FADE = 2

/** Background music on two decks. Every change, including to the next track of a playlist, is a crossfade. */
export class Music {
  private readonly decks: [Deck, Deck]
  private live = 0
  private playing: string | null = null
  private last: string | null = null
  private wanted: Playlist | null = null
  private audible = true
  private skipping = false
  private fadingUntil = 0
  private pending = 0

  constructor(graph: Graph, private readonly library: Library) {
    this.decks = [new Deck(graph), new Deck(graph)]
    for (const deck of this.decks) {
      deck.element.addEventListener('timeupdate', () => this.watch(deck))
      deck.element.addEventListener('ended', () => this.watch(deck))
    }
  }

  bless() {
    for (const deck of this.decks) deck.bless()
  }

  /** `whenever` waits for the end of the current track, for changes that should not interrupt. */
  want(playlist: Playlist | null, whenever: boolean) {
    this.wanted = playlist
    if (!whenever || !this.playing) this.apply()
    this.announce()
  }

  skip() {
    if (this.tracks().length < 2) return
    this.skipping = true
    this.apply()
  }

  /** Nothing is streamed while the music is off or at zero. */
  setAudible(audible: boolean) {
    if (audible === this.audible) return
    this.audible = audible
    this.apply()
  }

  setPaused(paused: boolean) {
    if (paused) for (const deck of this.decks) deck.element.pause()
    else if (this.playing) this.decks[this.live].play()
  }

  /** Those of the wanted playlist that can be heard now. */
  private tracks() {
    return this.audible ? tracksOf(this.wanted).filter((id) => this.library.files(id).length) : []
  }

  private apply() {
    const tracks = this.tracks()
    const settled = this.playing ? tracks.includes(this.playing) : !tracks.length
    if (this.skipping || !settled) this.change()
  }

  private watch(deck: Deck) {
    if (deck === this.decks[this.live] && this.playing && deck.remaining <= FADE) this.change()
  }

  private change() {
    const wait = this.fadingUntil - performance.now()
    if (wait > 0) {
      clearTimeout(this.pending)
      this.pending = window.setTimeout(() => this.apply(), wait)
      return
    }
    this.skipping = false
    if (this.playing) this.decks[this.live].fadeOut(FADE)
    this.playing = draw(this.tracks(), this.last)
    if (this.playing) {
      this.last = this.playing
      this.live = 1 - this.live
      this.decks[this.live].start(this.library.files(this.playing)[0], FADE)
    }
    this.fadingUntil = performance.now() + FADE * 1000 + 150
    this.announce()
  }

  private announce() {
    const title = this.playing && this.library.name(this.playing)
    const hasNext = this.tracks().length > 1
    const shown = useNowPlaying.getState()
    if (shown.title !== title || shown.hasNext !== hasNext) useNowPlaying.setState({ title, hasNext })
  }
}
