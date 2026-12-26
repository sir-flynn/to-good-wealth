interface Voice { id: string; stop(): void }

/** Caps simultaneous effects: a repeated cue replaces its oldest copy, and a full house replaces the oldest of all. */
export class Voices {
  private active: Voice[] = []

  constructor(private readonly total: number, private readonly perCue: number) {}

  /** Returns a function to call when the voice has finished by itself. */
  add(id: string, stop: () => void, perCue = this.perCue): () => void {
    const same = this.active.filter((voice) => voice.id === id)
    if (same.length >= perCue) this.end(same[0])
    else if (this.active.length >= this.total) this.end(this.active[0])
    const voice = { id, stop }
    this.active.push(voice)
    return () => this.remove(voice)
  }

  private end(voice: Voice) {
    this.remove(voice)
    voice.stop()
  }

  private remove(voice: Voice) {
    this.active = this.active.filter((other) => other !== voice)
  }
}
