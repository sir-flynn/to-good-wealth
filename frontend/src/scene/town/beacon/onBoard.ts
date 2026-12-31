// The ground for the beacon and the camera, from the handle of the towns on the board.
import { Vector3 } from 'three'
import { TOWN_REACH, TOWN_SCALE } from '../../layout'
import type { How } from '../changes'
import { type BoardTowns, boardTowns } from '../handle'
import type { PublicHolding } from '../publicTown'
import { TALLEST } from '../weights'
import type { Block, Grounds, Island, Piece } from './grounds'
import type { Rise } from './rise'

/** Metres to about the top of what stands on a block of each weight. The handle does not say, so these are a little more than most are. */
const TOPS = [5, 14, 17, 18, 21, 24, 26]
/** Metres that the handle lowers a block by when it is asked for none of it. */
const SINKS = 42
/** What was there already of something that grows is all but a storey of it. */
const GROWS = 3.4
/** What grows on a cleared plot comes up in this long, and a drawing that has not come by then is not waited for. */
const [CLEARED_SECONDS, PATIENCE] = [0.7, 5]

const told = ({ plot, name, level, stage, runDown }: Pick<PublicHolding, 'plot' | 'name' | 'level' | 'stage' | 'runDown'>) => JSON.stringify([plot, name, level, stage, runDown])
const same = (a: readonly PublicHolding[] | readonly Parameters<typeof told>[0][], b: readonly PublicHolding[]) => a.length === b.length && a.every((each) => b.some((other) => told(each) === told(other)))

interface Clearing { playerId: string; block: number; after: readonly PublicHolding[]; waited: number; share: number }

/** Blocks go up in one piece here, whatever the level of quality: the handle has no more to offer than how far one has risen. */
export class GroundsOnBoard implements Grounds {
  private clearings: Clearing[] = []

  /** `people` says who is at the table. */
  constructor(private readonly people: () => readonly string[], private readonly towns: BoardTowns = boardTowns) {}

  island(playerId: string): Island | null {
    const [place, shown] = [this.towns.whereIs(playerId), this.towns.shown(playerId)]
    return place && shown && { at: new Vector3(...place.position), turn: place.rotation, reach: TOWN_REACH, high: TALLEST[shown.town.rank] * TOWN_SCALE }
  }

  block(playerId: string, block: number): Block | null {
    const place = this.towns.block(playerId, block)
    if (!place) return null
    const { position: [x, y, z], rotation: turn, wide, deep } = place
    // from the middle of its ground to the middle of its front
    return { at: new Vector3(x + (Math.sin(turn) * deep) / 2, y, z + (Math.cos(turn) * deep) / 2), turn, wide, deep, high: y + this.top(playerId, block) * TOWN_SCALE }
  }

  piece(playerId: string, block: number, how: How, after: readonly PublicHolding[]): Piece | null {
    if (!this.towns.shown(playerId)) return null
    this.clearings = this.clearings.filter((each) => each.playerId !== playerId || each.block !== block)
    const letGo = how === 'leaves' ? this.towns.hold(playerId) : null
    let over = false
    return {
      ready: () => how === 'leaves' || this.isDrawn(playerId, block, after),
      show: ({ walls, tall }: Rise) => {
        const [top, all] = [this.top(playerId, block), how === 'stretches' ? GROWS : 0]
        const under = how === 'stretches' ? ((1 - tall) / 0.28) * all : (1 - walls) * top
        this.towns.raise(playerId, block, how !== 'stretches' && walls <= 0 ? 0 : 1 - under / SINKS)
      },
      release: () => {
        if (over) return
        over = true
        letGo?.()
        if (how === 'leaves' && !this.isDrawn(playerId, block, after)) this.clearings.push({ playerId, block, after, waited: 0, share: 0 })
        else this.towns.raise(playerId, block, 1)
      },
    }
  }

  /** Brings up what grows where something has gone, once it has been drawn. Says whether anything is coming up. */
  tick(delta: number): boolean {
    for (const each of this.clearings) {
      each.waited += delta
      if (each.waited < PATIENCE && !this.isDrawn(each.playerId, each.block, each.after)) continue
      each.share = Math.min(1, each.share + delta / CLEARED_SECONDS)
      this.towns.raise(each.playerId, each.block, 1 - ((1 - each.share) * TOPS[0]) / SINKS)
    }
    this.clearings = this.clearings.filter(({ share }) => share < 1)
    return this.clearings.length > 0
  }

  /** Everything stands where it belongs. */
  clear() {
    for (const { playerId, block } of this.clearings) this.towns.raise(playerId, block, 1)
    this.clearings = []
  }

  /** Blocks are boxes to a camera, which is near enough to keep it out of them. */
  over(x: number, z: number) {
    let high = 0
    for (const playerId of this.people()) {
      this.towns.shown(playerId)?.blocks.forEach(({ position: [bx, by, bz], rotation, wide, deep }, block) => {
        const [dx, dz] = [x - bx, z - bz]
        const [across, back] = [dx * Math.cos(rotation) - dz * Math.sin(rotation), dx * Math.sin(rotation) + dz * Math.cos(rotation)]
        if (Math.abs(across) < wide / 2 && Math.abs(back) < deep / 2) high = Math.max(high, by + this.top(playerId, block) * TOWN_SCALE)
      })
    }
    return high
  }

  private top(playerId: string, block: number) { return TOPS[this.towns.shown(playerId)?.town.blocks[block].weight ?? 0] }
  private isDrawn(playerId: string, block: number, after: readonly PublicHolding[]) { return same(this.towns.shown(playerId)?.town.blocks[block].buildings ?? [], after) }
}
