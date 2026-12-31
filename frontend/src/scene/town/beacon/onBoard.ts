// The ground for the beacon and the camera, from the handle of the towns on the board.
import { Vector3 } from 'three'
import type { Preset } from '../../../settings/quality'
import { TOWN_REACH, TOWN_SCALE } from '../../layout'
import type { How } from '../changes'
import { piecesOn } from '../draw/weld'
import { type BoardTowns, boardTowns, type Shown } from '../handle'
import type { PublicHolding } from '../publicTown'
import { TALLEST } from '../weights'
import type { Block, Grounds, Island, Piece } from './grounds'
import { BEFORE, riseAt, type Rise } from './rise'
import { Rising } from './Rising'

/** What grows on a cleared plot comes up in this long, and a drawing that has not come by then is not waited for. */
const [CLEARED_SECONDS, PATIENCE] = [0.7, 5]
/** Something that grows starts from as high as it was, but always so far below what it will be that it is seen to grow. */
const [LEAST_BEFORE, MOST_BEFORE] = [0.6, 0.95]

const GONE = riseAt('leaves', 1)

const told = ({ plot, name, level, stage, runDown }: Pick<PublicHolding, 'plot' | 'name' | 'level' | 'stage' | 'runDown'>) => JSON.stringify([plot, name, level, stage, runDown])
const same = (a: readonly Parameters<typeof told>[0][], b: readonly PublicHolding[]) => a.length === b.length && a.every((each) => b.some((other) => told(each) === told(other)))

/** A block that something is happening to. It is drawn by itself, and the town's own is kept down out of sight. */
interface Stage {
  playerId: string
  block: number
  how: How
  after: readonly PublicHolding[]
  rising: Rising | null
  /** The drawing that `rising` has its shapes from. */
  from: Shown | null
  /** Whether that is the drawing this is about: the town as it was for what leaves, and as it is now for the rest. */
  right: boolean
  /** How high it all was before. */
  was: number
  rise: Rise
  warm: number
  /** It has gone, and what grows there now is on its way: how long since, and how far that has come up. */
  clearing: { waited: number; share: number } | null
}

/** Blocks go up and come down as the level of quality says, from the shapes of the town that stands there. */
export class GroundsOnBoard implements Grounds {
  arrival: Preset['arrival'] = 'whole'
  /** Whether the graphics card has all that it needs to draw a block by itself. Until then nothing begins. */
  prepared = true
  private readonly stages = new Map<string, Stage>()
  private unwatch: (() => void) | null = null

  constructor(private readonly towns: BoardTowns = boardTowns, private readonly make = (...of: ConstructorParameters<typeof Rising>) => new Rising(...of)) {}

  island(playerId: string): Island | null {
    const [place, shown] = [this.towns.whereIs(playerId), this.towns.shown(playerId)]
    return place && shown && { at: new Vector3(...place.position), turn: place.rotation, reach: TOWN_REACH, high: TALLEST[shown.town.rank] * TOWN_SCALE }
  }

  block(playerId: string, block: number): Block | null {
    const place = this.towns.block(playerId, block)
    if (!place) return null
    const { position: [x, y, z], rotation: turn, wide, deep, high } = place
    // from the middle of its ground to the middle of its front
    return { at: new Vector3(x + (Math.sin(turn) * deep) / 2, y, z + (Math.cos(turn) * deep) / 2), turn, wide, deep, high: y + high }
  }

  piece(playerId: string, block: number, how: How, after: readonly PublicHolding[]): Piece | null {
    const place = this.towns.block(playerId, block)
    if (!place) return null
    this.unwatch ??= this.towns.watch((id) => { for (const stage of [...this.stages.values()]) if (stage.playerId === id) this.stand(stage) })
    const key = `${playerId} ${block}`
    const last = this.stages.get(key) // something else has just gone from there, and its ground stays bare meanwhile
    const stage: Stage = {
      playerId, block, how, after, rising: last?.rising ?? null, from: last?.from ?? null, right: false, was: last?.was ?? place.high, rise: riseAt(how, 0), warm: 0, clearing: null,
    }
    this.stages.set(key, stage)
    this.stand(stage)
    const letGo = how === 'leaves' ? this.towns.hold(playerId) : null
    let over = false
    return {
      ready: () => this.prepared && stage.right,
      show: (rise, warm = 0) => {
        if (over) return
        Object.assign(stage, { rise, warm })
        if (stage.right) this.draw(stage)
      },
      release: () => {
        if (over) return
        over = true
        letGo?.()
        if (this.stages.get(key) !== stage) return
        if (how !== 'leaves' || this.isDrawn(stage)) return this.end(stage)
        Object.assign(stage, { clearing: { waited: 0, share: 0 }, right: false, rise: { ...GONE } })
        this.draw(stage)
      },
    }
  }

  /** Brings up what grows where something has gone, once it has been drawn. Says whether anything is coming up. */
  tick(delta: number): boolean {
    let going = false
    for (const stage of [...this.stages.values()]) {
      const { clearing, playerId } = stage
      if (!this.towns.shown(playerId)) this.end(stage)
      if (!clearing) continue
      going = true
      clearing.waited += delta
      if (stage.right) {
        clearing.share += delta / CLEARED_SECONDS
        stage.rise = { ...riseAt('rises', clearing.share), edge: 0 }
        this.draw(stage)
      }
      if (clearing.share >= 1 || (!stage.right && clearing.waited >= PATIENCE)) this.end(stage)
    }
    return going
  }

  /** Everything stands where it belongs. */
  clear() {
    for (const stage of [...this.stages.values()]) this.end(stage)
    this.unwatch?.()
    this.unwatch = null
  }

  /** Blocks are boxes to a camera, which is near enough to keep it out of them. */
  over(playerId: string) {
    const boxes = (this.towns.shown(playerId)?.blocks ?? []).map(({ position: [x, y, z], rotation, wide, deep, high }) =>
      ({ x, z, cos: Math.cos(rotation), sin: Math.sin(rotation), across: wide / 2, back: deep / 2, top: y + high }))
    return (px: number, pz: number) => {
      let highest = 0
      for (const { x, z, cos, sin, across, back, top } of boxes) {
        const [dx, dz] = [px - x, pz - z]
        if (top > highest && Math.abs(dx * cos - dz * sin) < across && Math.abs(dx * sin + dz * cos) < back) highest = top
      }
      return highest
    }
  }

  /** Has a block drawn from the town that is on show now. What arrives leaves the old town alone until the new one is there. */
  private stand(stage: Stage) {
    const { playerId, block, how, clearing } = stage
    const shown = this.towns.shown(playerId)
    if (!shown) return this.end(stage)
    const right = (how === 'leaves' && !clearing) || this.isDrawn(stage)
    if (!right && !stage.rising) return
    if (stage.from !== shown) {
      this.drop(stage)
      const { drawing: { mesh, ranges, light, steps }, blocks } = shown
      const foot = (blocks[block].position[1] - this.towns.whereIs(playerId)!.position[1]) / TOWN_SCALE
      stage.rising = this.make(mesh.geometry, piecesOn(block).map((bag) => ranges[bag]), foot, foot + blocks[block].high / TOWN_SCALE, {
        map: light.uMap.value, paint: light.uPaint.value, steps, light, arrival: this.arrival,
      })
      stage.from = shown
      stage.rising.group.scale.copy(mesh.scale)
      mesh.parent?.add(stage.rising.group)
      this.towns.raise(playerId, block, 0)
    }
    stage.right = right
    this.draw(stage)
  }

  private draw({ rising, right, rise, warm, how, was, from, block }: Stage) {
    if (!right) return rising?.show(GONE)
    if (how !== 'stretches') return rising?.show(rise, warm)
    // from as high as it stood until now
    const before = Math.min(MOST_BEFORE, Math.max(LEAST_BEFORE, was / from!.blocks[block].high))
    rising?.show({ ...rise, tall: before + ((rise.tall - BEFORE) / (1 - BEFORE)) * (1 - before) }, warm)
  }

  private drop(stage: Stage) {
    stage.rising?.group.removeFromParent()
    stage.rising?.dispose()
    stage.rising = null
  }
  private end(stage: Stage) {
    this.drop(stage)
    const key = `${stage.playerId} ${stage.block}`
    if (this.stages.get(key) !== stage) return
    this.stages.delete(key)
    this.towns.raise(stage.playerId, stage.block, 1)
  }
  private isDrawn({ playerId, block, after }: Stage) { return same(this.towns.shown(playerId)?.town.blocks[block].buildings ?? [], after) }
}
