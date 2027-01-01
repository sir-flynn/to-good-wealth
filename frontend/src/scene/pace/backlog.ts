import type { WebGLRenderer } from 'three'
import { thrift } from '../stage/thrift'

/** Pictures the graphics card may still be drawing when another is asked for. */
const MOST = 3
/** A fence this old has been forgotten, as when the card has given up. */
const FORGOTTEN_MS = 400
/** Where only one may wait, it is waited for longer: a slow card takes as long as that, and more would pile up behind its back. */
const FORGOTTEN_ALONE_MS = 2000
/**
 * While something else is made ready, how long the card has for that after each picture, beside what the picture took, and at most. With all of
 * that, pictures come no further apart than EVEN_MS unless the card is so slow that it would have less than half of its time for the other.
 */
const [REST, MOST_REST_MS, EVEN_MS] = [2, 1000, 200]
/** From how many pictures it is known what one usually takes. Now and then one is late, as when a shader is being made. */
const USUAL_OF = 4

interface Fence { sync: WebGLSync; at: number }

/**
 * Keeps a page from asking for pictures faster than the graphics card can draw them. A browser lets them pile up, all goes well for a second,
 * and then the page stands still for as long as it takes to catch up. With this a card that is behind draws fewer pictures, evenly.
 */
export class Backlog {
  private gl: WebGL2RenderingContext | null = null
  private readonly fences: Fence[] = []
  /** How many pictures each of those who watch lets wait. */
  private readonly watchers = new Map<symbol, number>()
  /** What the last few pictures took, the latest first, and when that one was seen to be done. */
  private took: number[] = []
  private doneAt = -Infinity

  /** Keeps count from now on, and lets no more than `most` pictures wait. Returns how to stop. */
  watch(gl: WebGL2RenderingContext, most = MOST): () => void {
    this.gl = gl
    const watcher = Symbol()
    this.watchers.set(watcher, most)
    return () => {
      if (!this.watchers.delete(watcher) || this.watchers.size) return
      for (const { sync } of this.fences.splice(0)) gl.deleteSync(sync)
      this.gl = null
      this.took = []
    }
  }

  /** Whether the next picture had better wait for another refresh of the screen. */
  full(now: number): boolean {
    const { gl, fences } = this
    if (!gl) return false
    const most = Math.min(...this.watchers.values())
    const forgotten = most > 1 ? FORGOTTEN_MS : FORGOTTEN_ALONE_MS
    while (fences.length && (now - fences[0].at > forgotten || gl.getSyncParameter(fences[0].sync, gl.SYNC_STATUS) === gl.SIGNALED)) {
      const { sync, at } = fences.shift()!
      gl.deleteSync(sync)
      this.took = [now - at, ...this.took].slice(0, USUAL_OF)
      this.doneAt = now
    }
    return fences.length >= most
  }

  /**
   * Whether the card should have its time to itself just now, for what is being made ready. That is handed over a little with each refresh of the
   * screen, so if a slow card drew the board every time, a place could take minutes to make. Ask `full` first.
   */
  resting(now: number): boolean {
    return this.gl !== null && (this.fences.length > 0 || now - this.doneAt < this.rest)
  }

  /** A picture that was late has had its rest already: to rest as long again would double the wait. */
  private get rest() {
    if (!this.took.length) return 0
    const usual = Math.min(...this.took)
    const rest = Math.min(MOST_REST_MS, usual * REST, Math.max(usual, EVEN_MS - usual))
    return usual + rest - this.took[0]
  }

  /** A picture has just been asked for. */
  drew(now: number) {
    const { gl } = this
    const sync = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!gl || !sync) return
    gl.flush() // or the card may not hear of the fence until the next picture
    this.fences.push({ sync, at: now })
  }
}

export const backlog = new Backlog()

/** How long the board is still drawn one picture at a time. The first ones of a new level are the slowest. */
const SETTLED_MS = 2000
/**
 * Has one picture wait at the most, as around a change of level, until a little after the returned function is called. Pictures that pile up make
 * the browser itself stand still, until the card has done enough of them for it to show the next.
 */
export function oneAtATime(gl: Pick<WebGLRenderer, 'getContext'>): () => void {
  const stop = backlog.watch(gl.getContext() as WebGL2RenderingContext, 1)
  return () => { setTimeout(stop, SETTLED_MS) }
}

let guests = 0
/** Something large is being made ready on the card, so a board at rest draws less until the returned function is called. */
export function giveWay(gl: WebGLRenderer): () => void {
  const stop = backlog.watch(gl.getContext() as WebGL2RenderingContext)
  guests++
  thrift.busy = true
  let giving = true
  return () => {
    if (!giving) return
    giving = false
    stop()
    thrift.busy = --guests > 0
  }
}
