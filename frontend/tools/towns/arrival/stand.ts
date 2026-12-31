// Towns that stand still for the beacon to be tried on, drawn in one go. The game draws its own, away from the page.
import { type DataTexture, Group, Mesh, type MeshStandardMaterial, Vector3 } from 'three'
import type { Preset } from '../../../src/settings/quality'
import type { GameState } from '../../../src/net/protocol'
import type { Block, Piece, TownsOnBoard } from '../../../src/scene/town/beacon/handle'
import { Rising, without } from '../../../src/scene/town/beacon/Rising'
import { STANDS } from '../../../src/scene/town/beacon/rise'
import { type Character, describeTown, type Town } from '../../../src/scene/town/describe'
import { SPAN, TALL, type Sheet } from '../../../src/scene/town/draw/fromAbove'
import { geometryOf, textureOf } from '../../../src/scene/town/draw/handOver'
import { townMaterial, type TownLight } from '../../../src/scene/town/draw/material'
import { bagsOf, type Detail, drawTown, type DrawnTown } from '../../../src/scene/town/draw/town'
import { FINE } from '../../../src/scene/town/draw/weld'
import type { Plan } from '../../../src/scene/town/plans/plan'
import { planNamed } from '../../../src/scene/town/plans'
import { publicTown } from '../../../src/scene/town/publicTown'

/** Board units to a metre of a town. */
export const SCALE = 1 / 12
/** The bags of a town before those of its blocks, and how many blocks there are. */
const [FIRST, BLOCKS] = [2, 12]
const UP = new Vector3(0, 1, 0)

export interface Site { at: [number, number]; character: Character; plan: number }

interface Drawn { town: Town; made: DrawnTown; mesh: Mesh; map: DataTexture; paint: DataTexture; light: TownLight; tops: number[] }
interface Hold { block: number; rising: Rising | null; released: boolean; leaves: boolean }

class Stood {
  readonly group = new Group()
  drawn: Drawn | null = null
  holds: Hold[] = []
  private wanted: { town: Town; colour: string } | null = null

  constructor(readonly site: Site, readonly plan: Plan, readonly turn: number, private readonly detail: Detail, private readonly arrival: Preset['arrival'], private readonly sun: Vector3) {
    this.group.position.set(site.at[0], 0, site.at[1])
    this.group.rotation.y = turn
    this.group.scale.setScalar(SCALE / FINE)
  }

  want(town: Town, colour: string) {
    this.wanted = { town, colour }
    this.draw()
  }

  /** Draws the town as it is now, unless something of it is still on its way out. */
  draw() {
    if (!this.wanted || this.holds.some(({ leaves }) => leaves)) return
    const { town, colour } = this.wanted
    this.wanted = null
    if (this.drawn) this.group.remove(this.drawn.mesh)
    const made = drawTown(town, this.plan, colour, this.detail)
    const [map, paint] = [textureOf(made.heights), textureOf(made.paints)]
    const { material, light } = townMaterial({ map, paint, steps: this.detail.steps })
    light.uSun.value.copy(this.sun).applyAxisAngle(UP, -this.turn)
    light.uSun.value.y = Math.max(0.24, light.uSun.value.y)
    light.uSun.value.normalize()
    const mesh = new Mesh(geometryOf(made.mesh), [material] as MeshStandardMaterial[])
    const bags = bagsOf(town, this.plan, colour, this.detail)
    const tops = this.plan.blocks.map(({ high }, i) => Math.max(high, ...[FIRST + i, FIRST + BLOCKS + i].flatMap((bag) => bags[bag].positions.filter((_, k) => k % 3 === 1))))
    this.drawn = { town, made, mesh, map, paint, light, tops }
    this.group.add(mesh)
    for (const hold of this.holds) this.raise(hold)
    this.hide()
  }

  raise(hold: Hold) {
    const { made, mesh, map, paint, light, tops } = this.drawn!
    const { block } = hold
    hold.rising = new Rising(mesh.geometry, [made.mesh.ranges[FIRST + block], made.mesh.ranges[FIRST + BLOCKS + block]], this.plan.blocks[block].high, tops[block], { map, paint, light, steps: this.detail.steps, arrival: this.arrival })
    this.group.add(hold.rising.group)
  }

  hide() {
    const { made, mesh } = this.drawn!
    mesh.geometry.clearGroups()
    for (const [start, count] of without(made.mesh, this.holds.filter(({ rising }) => rising).flatMap(({ block }) => [FIRST + block, FIRST + BLOCKS + block]))) mesh.geometry.addGroup(start, count, 0)
  }
}

export class Stand implements TownsOnBoard {
  readonly group = new Group()
  private readonly stood = new Map<string, Stood>()

  constructor(private readonly detail: Detail, private readonly arrival: Preset['arrival'], private readonly sun: Vector3) {}

  async put(state: GameState, sites: Record<string, Site>) {
    for (const player of state.players) {
      const site = sites[player.id]
      let stood = this.stood.get(player.id)
      if (!stood) {
        stood = new Stood(site, await planNamed(`${site.character}-${site.plan}`), Math.atan2(-site.at[0], -site.at[1]), this.detail, this.arrival, this.sun)
        this.stood.set(player.id, stood)
        this.group.add(stood.group)
      }
      stood.want({ ...describeTown(7, site.character, publicTown(player)), plan: site.plan - 1 }, player.colour)
    }
  }

  island(playerId: string) {
    const stood = this.stood.get(playerId)
    if (!stood?.drawn) return null
    return { at: stood.group.position.clone(), turn: stood.turn, reach: 5, high: Math.max(...stood.drawn.tops) * SCALE }
  }

  block(playerId: string, block: number): Block | null {
    const stood = this.stood.get(playerId)
    if (!stood?.drawn) return null
    const { at: [x, z], turn, wide, deep, high } = stood.plan.blocks[block]
    const at = new Vector3(x, high, z).multiplyScalar(SCALE).applyAxisAngle(UP, stood.turn).add(stood.group.position)
    return { at, turn: stood.turn + turn, wide: wide * SCALE, deep: deep * SCALE, high: stood.drawn.tops[block] * SCALE }
  }

  piece(playerId: string, block: number, how: Parameters<TownsOnBoard['piece']>[2]): Piece | null {
    const stood = this.stood.get(playerId)
    if (!stood) return null
    const hold: Hold = { block, rising: null, released: false, leaves: how === 'leaves' }
    stood.holds.push(hold)
    if (hold.leaves) {
      stood.raise(hold)
      stood.hide()
    }
    return {
      ready: () => hold.rising !== null,
      show: (rise, warm) => hold.rising?.show(rise, warm),
      release() {
        if (hold.released) return
        hold.released = true
        stood.holds = stood.holds.filter((each) => each !== hold)
        hold.rising?.show(STANDS)
        if (hold.rising) stood.group.remove(hold.rising.group)
        hold.rising?.dispose()
        stood.hide()
        stood.draw()
      },
    }
  }

  near() { return () => {} }

  over(x: number, z: number) {
    for (const { drawn, group, turn } of this.stood.values()) {
      if (!drawn) continue
      const at = new Vector3(x - group.position.x, 0, z - group.position.z).applyAxisAngle(UP, -turn).divideScalar(SCALE)
      if (Math.max(Math.abs(at.x), Math.abs(at.z)) < SPAN / 2) return heightIn(drawn.made.heights, at.x, at.z) * SCALE
    }
    return 0
  }
}

const heightIn = ({ size, data }: Sheet, x: number, z: number) => {
  const dot = (v: number) => Math.min(size - 1, Math.floor(((v + SPAN / 2) / SPAN) * size))
  return (data[(dot(z) * size + dot(x)) * 4] / 255) * TALL
}
