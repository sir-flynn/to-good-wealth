import type { Group, Mesh } from 'three'

/** What a journey may do with the globe while it holds it. Everything is in the space of the board. */
export interface GlobeParts {
  /** Turns the ball with its pins. In its axes north is up and a place lies along `placeVector`. */
  turning: Group
  /** The ball alone, to be hidden once the planet covers it. */
  ball: Mesh
  /** Turns the band, hoop, cup and foot. */
  stand: Group
  /** Everything of the stand, to be cut out of whatever is laid over the ball. Read the geometry of each anew for each picture: `fit` changes it. */
  covers: Mesh[]
  /** Shapes fine enough for a camera this far from the middle of the ball, on the board. Call it before each picture. */
  fit(distance: number): void
}

/**
 * The globe as a journey finds it. There are parts only once the finer globe stands on the board; until then, and wherever there are no
 * maps, there is nothing to hold and nowhere to go.
 */
export class BoardGlobe {
  parts: GlobeParts | null = null
  /** How much of the pins shows, 0 to 1. Whoever holds the globe may change it. */
  marks = 1
  private holder: object | null = null

  get held() { return this.holder !== null }

  /** Stops the globe turning by itself. Returns how to give it back, or null if there is none or somebody has it. */
  hold(): (() => void) | null {
    if (!this.parts || this.holder) return null
    const mine = {}
    this.holder = mine
    return () => {
      if (this.holder !== mine) return
      this.holder = null
      this.marks = 1
      if (!this.parts) return
      this.parts.ball.visible = true
      this.parts.stand.rotation.set(0, 0, 0)
    }
  }

  /** The graphics card has given up, or the canvas has gone, so whoever holds the globe holds nothing. */
  withdraw() {
    this.parts = null
    this.holder = null
    this.marks = 1
  }
}

export const boardGlobe = new BoardGlobe()
