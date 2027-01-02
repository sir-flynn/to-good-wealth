// What the rest of the scene may ask of the towns on the board: where something stands, to have a block sink or rise, to have a town
// wait before it changes, and to have one drawn finely. It brings neither three.js nor the towns' code with it. See "The handle" in
// frontend/README.md.
import type { Mesh } from 'three'
import type { TownPlace, Vec3 } from '../layout'
import type { Town } from './describe'
import type { TownLight } from './draw/material'
import type { Welded } from './draw/weld'
import { BLOCKS } from './weights'

/** Where one block stands, on the board and in its units. */
export interface BlockPlace {
  /** The middle of the ground it is built on. */
  position: Vec3
  /** Yaw that turns +z to the way its front looks. */
  rotation: number
  wide: number
  deep: number
  /** From there to the top of the highest thing on it. */
  high: number
}
/** What the town on show is drawn with, for whoever draws a part of it in another way. All of it goes when another drawing takes its place. */
export interface Drawing {
  mesh: Mesh
  /** Where each of its pieces is in the index. */
  ranges: Welded['ranges']
  /** Its light, and its two pictures from above. */
  light: TownLight
  /** How far the light is followed for shade. */
  steps: number
}
/** What is to be seen of somebody's town at this moment, which is a little behind the state of the game. */
export interface Shown {
  town: Town
  near: boolean
  blocks: readonly BlockPlace[]
  drawing: Drawing
}

const UP = Array<number>(BLOCKS).fill(1)

export class BoardTowns {
  private readonly places = new Map<string, TownPlace>()
  private readonly showing = new Map<string, Shown>()
  private readonly heights = new Map<string, number[]>()
  private readonly holds = new Map<string, Set<object>>()
  private readonly asked: { playerId: string }[] = []
  private readonly watchers = new Set<(playerId: string) => void>()
  private readonly callers = new Set<() => void>()
  private readonly last = new Map<string, Town>()

  /** Where a player's town stands, from the moment the game begins. Null for somebody who has none, and wherever there are no towns. */
  whereIs(playerId: string): TownPlace | null { return this.places.get(playerId) ?? null }
  /** What can be seen of it now. Null until it has been drawn. */
  shown(playerId: string): Shown | null { return this.showing.get(playerId) ?? null }
  /** Where the block for a plot stands. Null until the town has been drawn. */
  block(playerId: string, plot: number): BlockPlace | null { return this.shown(playerId)?.blocks[plot % BLOCKS] ?? null }

  /**
   * How far a block has risen out of the ground, from 0, out of sight, to 1, where it belongs. It is kept through every drawing of the town, so
   * ask for 0 as soon as the news comes and what is new is never seen before its time. Put it back to 1 at the end.
   */
  raise(playerId: string, plot: number, share: number) {
    const mine = this.heights.get(playerId) ?? [...UP]
    mine[plot % BLOCKS] = Math.min(1, Math.max(0, share))
    this.heights.set(playerId, mine)
  }
  /** Of each of the twelve blocks. */
  raised(playerId: string): readonly number[] { return this.heights.get(playerId) ?? UP }

  /** Leaves a town as it looks now, whatever happens in the game, as when something sold has yet to be seen to go. Returns how to let it catch up. */
  hold(playerId: string): () => void {
    const mine = {}
    const all = this.holds.get(playerId) ?? new Set()
    this.holds.set(playerId, all.add(mine))
    return () => { all.delete(mine) }
  }
  held(playerId: string) { return Boolean(this.holds.get(playerId)?.size) }

  /** Has a town drawn finely, for somebody who is about to look at it closely. One is at a time, the last to be asked for. Returns how to end it. */
  askNear(playerId: string): () => void {
    const mine = { playerId }
    this.asked.push(mine)
    for (const caller of this.callers) caller()
    return () => { const at = this.asked.indexOf(mine); if (at >= 0) this.asked.splice(at, 1) }
  }
  get nearAsked(): string | null { return this.asked.at(-1)?.playerId ?? null }

  /**
   * Called whenever another drawing of somebody's town has taken the place of the last, whose shapes are let go of straight after. Returns how to stop.
   */
  watch(watcher: (playerId: string) => void): () => void {
    this.watchers.add(watcher)
    return () => { this.watchers.delete(watcher) }
  }

  /** Called whenever somebody asks for a fine drawing, even where nobody has begun on the towns yet. Returns how to stop. */
  whenAsked(caller: () => void): () => void {
    this.callers.add(caller)
    return () => { this.callers.delete(caller) }
  }

  // ---------- for Keeper.ts alone
  /** What was last seen of a town before the graphics card gave up. */
  before(playerId: string): Town | null { return this.last.get(playerId) ?? null }
  stand(places: ReadonlyMap<string, TownPlace>) {
    this.places.clear()
    for (const [id, place] of places) this.places.set(id, place)
  }
  show(playerId: string, shown: Shown) {
    this.showing.set(playerId, shown)
    this.last.delete(playerId)
    for (const watcher of this.watchers) watcher(playerId)
  }
  /** There are no towns any more or, when the graphics card was lost, none until they have been drawn again. Whatever was asked for then still holds. */
  clear(lost = false) {
    this.places.clear()
    if (!lost) this.last.clear()
    for (const [id, { town }] of this.showing) this.last.set(id, town)
    this.showing.clear()
    if (lost) return
    this.heights.clear()
    this.holds.clear()
    this.asked.length = 0
  }
}

export const boardTowns = new BoardTowns()
