interface Voice { id: string; stop: Stop }

/** Fades a sound out over some seconds, or as good as at once. */
type Stop = (seconds?: number) => void

/** Caps simultaneous effects: a repeated cue replaces its oldest copy, and a full house replaces the oldest of all. */
export class Voices {
  private active: Voice[] = []

  constructor(private readonly total: number, private readonly perCue: number) {}

  /** Returns a function to call when the voice has finished by itself. */
  add(id: string, stop: Stop, perCue = this.perCue): () => void {
    const same = this.active.filter((voice) => voice.id === id)
    if (same.length >= perCue) this.end(same[0])
    else if (this.active.length >= this.total) this.end(this.active[0])
    const voice = { id, stop }
    this.active.push(voice)
    return () => this.remove(voice)
  }

  /** Fades out every voice with one of these cues. */
  endAll(which: (id: string) => boolean, seconds: number) {
    for (const voice of this.active.filter(({ id }) => which(id))) this.end(voice, seconds)
  }

  private end(voice: Voice, seconds?: number) {
    this.remove(voice)
    voice.stop(seconds)
  }

  private remove(voice: Voice) {
    this.active = this.active.filter((other) => other !== voice)
  }
}
