import type { Camera, Layers, Scene } from 'three'
import type { Preparation } from './preparation'
import { type Drawn, isDrawn } from './understudy'

/** Somebody who has waited this long is let in, ready or not: late is better than never. */
const PATIENCE_MS = 15_000

/**
 * Looks over the board before each picture for anything that was not there before, such as the pieces at the start of a game, and keeps it
 * back until the graphics card has all that it is drawn with. What joins together appears together.
 */
export class Newcomers {
  /** What has been let in, with the shape and the material it had. */
  private readonly met = new WeakMap<Drawn, { geometry: unknown; material: unknown }>()
  private readonly waiting = new Map<Layers, number>()
  private ended = false

  constructor(private readonly scene: Scene, private readonly camera: () => Camera, private readonly preparation: Preparation) {}

  /** Whoever is there already has been prepared. */
  welcome(things: Iterable<Drawn>) { for (const thing of things) this.note(thing) }

  look() {
    const fresh: Drawn[] = []
    this.scene.traverse((thing) => {
      if (!isDrawn(thing)) return
      const was = this.met.get(thing)
      if (was && was.geometry === thing.geometry && was.material === thing.material) return
      this.note(thing)
      // What was seen a moment ago stays. It may hold up a picture, where leaving it out would be a blink.
      if (!was && !this.preparation.isKnown(thing) && !this.preparation.isAtHand(thing, this.camera())) fresh.push(thing)
    })
    if (fresh.length) void this.admit(fresh)
  }

  private note(thing: Drawn) { this.met.set(thing, { geometry: thing.geometry, material: thing.material }) }

  private async admit(fresh: Drawn[]) {
    const held = new Set(fresh.map(({ layers }) => layers).filter((layers) => !this.waiting.has(layers)))
    for (const layers of held) {
      this.waiting.set(layers, layers.mask)
      layers.mask = 0
    }
    const until = performance.now() + PATIENCE_MS
    const admitted = this.preparation.make(fresh, this.camera(), () => !this.ended && performance.now() < until)
    await admitted.catch((error: unknown) => console.warn('Shown before it was ready:', error))
    this.letIn(held)
  }

  private letIn(held: Iterable<Layers>) {
    for (const layers of [...held]) {
      const mask = this.waiting.get(layers)
      if (mask !== undefined) layers.mask = mask
      this.waiting.delete(layers)
    }
  }

  end() {
    this.ended = true
    this.letIn(this.waiting.keys())
  }
}

/** Whoever is at the door now: nobody until the first picture, nor while another level is made ready. */
export const gate: { now: Newcomers | null } = { now: null }
