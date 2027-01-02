import { BufferAttribute, BufferGeometry, Group, Mesh, Vector3 } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeTown } from '../describe'
import type { TownLight } from '../draw/material'
import { BoardTowns } from '../handle'
import { publicTown } from '../publicTown'
import { flat, table, terrace } from '../stories'
import { GroundsOnBoard } from './onBoard'
import { type Rise, riseAt } from './rise'
import type { Rising } from './Rising'

const PLACE = { position: [-26, 0, -11.5] as [number, number, number], rotation: 1.2 }
type Flat = ReturnType<typeof flat>
const owned = (...list: Flat[]) => publicTown(table({ me: list }).players[0]).holdings

interface Made { of: BufferGeometry; foot: number; top: number; last: Rise | null; gone: boolean; group: Group }

/** A town that a test draws again whenever it likes, and what has been made of its blocks. */
function stand() {
  const towns = new BoardTowns()
  const made: Made[] = []
  const scene = new Group()
  towns.stand(new Map([['me', PLACE]]))
  const ground = new GroundsOnBoard(towns, (of, _, foot, top) => {
    const one: Made = { of, foot, top, last: null, gone: false, group: new Group() }
    made.push(one)
    return { group: one.group, show: (rise: Rise) => { one.last = rise }, dispose: () => { one.gone = true } } as unknown as Rising
  })
  let last: Mesh | null = null
  const drawAs = (high: number, near: boolean, ...list: Flat[]) => {
    const mesh = new Mesh(new BufferGeometry())
    if (last) scene.remove(last)
    scene.add(last = mesh)
    towns.show('me', {
      near, town: describeTown(1, 'canal', publicTown(table({ me: list }).players[0])),
      blocks: Array.from({ length: 12 }, (_, i) => ({ position: [-26 + i, 0.25, -11.5], rotation: 0, wide: 1, deep: 1, high })),
      drawing: { mesh, ranges: Array(26).fill({}), light: { uMap: {}, uPaint: {} } as unknown as TownLight, steps: 0 },
    })
    return mesh.geometry
  }
  const draw = (...list: Flat[]) => drawAs(1, false, ...list)
  draw()
  /** What is drawn by itself just now. */
  const alone = () => made.filter(({ gone }) => !gone)
  return { towns, draw, drawAs, ground, made, alone, scene }
}

describe('something that arrives', () => {
  it('leaves the old town as it is until the new one has been drawn, and then goes up from its shapes', () => {
    const { towns, draw, ground, alone, scene } = stand()
    const piece = ground.piece('me', 2, 'rises', owned(flat('a', 2)))!
    piece.show(riseAt('rises', 0))
    expect([towns.raised('me')[2], piece.ready(), alone().length]).toEqual([1, false, 0])
    const shapes = draw(flat('a', 2))
    expect(piece.ready()).toBe(true)
    const [rising] = alone()
    expect([rising.of === shapes, rising.foot, rising.top, rising.last?.walls]).toEqual([true, 3, 15, 0]) // metres
    expect([towns.raised('me')[2], rising.group.parent === scene]).toEqual([0, true])
    piece.show(riseAt('rises', 0.5))
    expect(rising.last!.walls).toBeGreaterThan(0.5)
    piece.release()
    piece.release()
    expect([alone().length, rising.group.parent, towns.raised('me')]).toEqual([0, null, Array(12).fill(1)])
  })

  it('goes on from the fine drawing when that comes, for the shapes of the last are let go of', () => {
    const { draw, drawAs, ground, made, alone } = stand()
    const piece = ground.piece('me', 2, 'rises', owned(flat('a', 2)))!
    draw(flat('a', 2))
    piece.show(riseAt('rises', 0.5))
    const shapes = drawAs(1, true, flat('a', 2))
    expect(made.map(({ gone }) => gone)).toEqual([true, false])
    expect(alone()[0].of).toBe(shapes)
    expect(alone()[0].last).toEqual(riseAt('rises', 0.5))
  })

  it('waits for the graphics card to be ready for it', () => {
    const { draw, ground } = stand()
    ground.prepared = false
    const piece = ground.piece('me', 2, 'rises', owned(flat('a', 2)))!
    draw(flat('a', 2))
    expect(piece.ready()).toBe(false)
    ground.prepared = true
    expect(piece.ready()).toBe(true)
  })
})

it('has what grows go on up from as high as it was, and be seen to', () => {
  for (const [was, is, from] of [[1, 1.25, 0.8], [1, 1.001, 0.95], [1, 4, 0.6]]) {
    const { drawAs, ground, alone } = stand()
    drawAs(was, false, flat('a', 2))
    const grown = flat('a', 2, { level: 1 })
    const piece = ground.piece('me', 2, 'stretches', owned(grown))!
    drawAs(is, false, grown)
    piece.show(riseAt('stretches', 0))
    expect(alone()[0].last!.tall).toBeCloseTo(from)
    piece.show(riseAt('stretches', 1))
    expect(alone()[0].last!.tall).toBeCloseTo(1)
  }
})

describe('something that goes', () => {
  it('is drawn from the town as it was, which is held, and then what grows there comes up', () => {
    const { towns, draw, ground, alone } = stand()
    draw(terrace('a', 2))
    const piece = ground.piece('me', 2, 'leaves', [])!
    expect([towns.held('me'), piece.ready(), alone()[0].last!.walls, towns.raised('me')[2]]).toEqual([true, true, 1, 0])
    piece.show(riseAt('leaves', 1))
    piece.release()
    expect(towns.held('me')).toBe(false)
    expect(ground.tick(0.1)).toBe(true)
    expect(alone()[0].last!.walls).toBe(0) // bare ground meanwhile
    const shapes = draw()
    ground.tick(0.3)
    expect([alone()[0].of === shapes, alone()[0].last!.edge]).toEqual([true, 0])
    expect(alone()[0].last!.walls).toBeGreaterThan(0)
    for (let i = 0; i < 6; i++) ground.tick(0.1)
    expect([towns.raised('me')[2], alone().length, ground.tick(0.1)]).toEqual([1, 0, false])
  })

  it('does not wait for ever for a drawing that never comes', () => {
    const { towns, draw, ground, alone } = stand()
    draw(terrace('a', 2))
    ground.piece('me', 2, 'leaves', [])!.release()
    for (let i = 0; i < 70; i++) ground.tick(0.1)
    expect([towns.raised('me')[2], alone().length]).toEqual([1, 0])
  })

  it('makes room for something new on the same ground without coming back', () => {
    const { towns, draw, ground, alone } = stand()
    draw(flat('a', 2))
    const going = ground.piece('me', 2, 'leaves', owned(flat('b', 2, { name: 'Lock-up garage' })))!
    going.show(riseAt('leaves', 1))
    const coming = ground.piece('me', 2, 'rises', owned(flat('b', 2, { name: 'Lock-up garage' })))!
    going.release()
    expect([towns.held('me'), towns.raised('me')[2], coming.ready(), alone().length, alone()[0].last!.walls]).toEqual([false, 0, false, 1, 0])
    draw(flat('b', 2, { name: 'Lock-up garage' }))
    expect([coming.ready(), alone().length]).toEqual([true, 1])
    coming.release()
    expect([towns.raised('me')[2], alone().length]).toEqual([1, 0])
  })
})

it('leaves nothing standing by itself when it all stops, or when there are no towns any more', () => {
  const { towns, draw, ground, alone } = stand()
  const piece = ground.piece('me', 2, 'rises', owned(flat('a', 2)))!
  draw(flat('a', 2))
  ground.clear()
  expect([alone().length, towns.raised('me')[2]]).toEqual([0, 1])
  piece.show(riseAt('rises', 0.5)) // whoever still has it does no harm
  piece.release()
  expect(alone().length).toBe(0)
  ground.piece('me', 2, 'leaves', [])
  towns.clear()
  ground.tick(0.1)
  expect(alone().length).toBe(0)
})

it('has nothing for somebody without a town', () => {
  const { ground } = stand()
  expect([ground.island('bea'), ground.block('bea', 0), ground.piece('bea', 0, 'rises', []), ground.over('bea')(0, 0)]).toEqual([null, null, null, 0])
})

it('says how high the town that is visited stands, and nothing of the others', () => {
  const { ground } = stand()
  const over = ground.over('me')
  expect([over(-26, -11.5), over(-26, -10.9), over(-40, -11.5)]).toEqual([1.25, 0, 0])
  expect(ground.block('me', 0)).toMatchObject({ high: 1.25, at: new Vector3(-26, 0.25, -11) })
})

describe('a block that is drawn by itself', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

  it('lets go of its shape, and leaves the town its numbers', async () => {
    vi.stubGlobal('document', { fonts: { load: () => new Promise(() => {}) } })
    const { Rising, spareRising } = await import('./Rising')
    const { townMaterial } = await import('../draw/material')
    const { DataTexture } = await import('three')
    const town = new BufferGeometry()
    for (const name of ['position', 'info']) town.setAttribute(name, new BufferAttribute(new Int16Array(12), 4))
    town.setIndex([0, 1, 2])
    town.computeBoundingSphere()
    const map = new DataTexture(null, 8, 8)
    const { light } = townMaterial({ map, paint: map, steps: 0 })
    const range = { walls: [0, 3], roof: [3, 0], fittings: [3, 0], things: [3, 0] } as never
    const rising = new Rising(town, [range], 0, 10, { map, paint: map, steps: 0, light, arrival: 'courses' })
    const shapes = (rising.group.children as Mesh[]).map(({ geometry }) => geometry)
    expect(shapes.every(({ boundingSphere }) => boundingSphere)).toBe(true) // three.js cannot work it out from the graphics card
    const left: string[][] = []
    for (const shape of shapes) shape.addEventListener('dispose', () => left.push([...Object.keys(shape.attributes), String(shape.index)]))
    const { understudy } = await import('../../change/understudy')
    let end = () => {}
    understudy.now = { then: (work: () => void) => { end = work } } as never
    rising.dispose()
    expect(shapes.every((shape) => shape.hasAttribute('position'))).toBe(true) // the last level's picture still shows it
    understudy.now = null
    end()
    expect(left).toEqual(Array(4).fill(['null']))
    expect([Object.keys(town.attributes), town.index?.count]).toEqual([['position', 'info'], 3])
    const spare = spareRising('parts', [{ heights: 8, steps: 5 }, { heights: 16, steps: 5 }])
    for (const { geometry } of spare.meshes) expect(geometry.hasAttribute('normal')).toBe(true) // as the town has, or other shaders are made ready
    expect(spare.meshes).toHaveLength(2)
    spare.dispose()
  })
})
