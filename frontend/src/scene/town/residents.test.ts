import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { defaultView, FOV, frame, viewDirection } from '../camera/framing'
import { insetsFor } from '../camera/insets'
import { TOWN_PLACES } from '../layout'
import { CHARACTERS } from './describe'
import { residentsOf, placeOf } from './residents'
import { characterOn, townSeed } from './seed'

const player = (id: string, street?: number, more: Partial<Player> = {}) => ({ id, street, colour: '#9DB8AE', piece: 'yacht', ring: 'inner', children: 0, holdings: [], bot: false, ...more }) as unknown as Player
const table = [player('ada', 0), player('bot', 1, { bot: true }), player('cy', 2)]
const streets = (residents: { id: string; street: number }[]) => residents.map(({ id, street }) => `${id} ${street}`)

describe('who has a town', () => {
  it('is everybody with a street, bots among them, and nobody in the lobby', () => {
    expect(streets(residentsOf({ players: table }))).toEqual(['ada 0', 'bot 1', 'cy 2'])
    expect(residentsOf({ players: [player('ada')] })).toEqual([])
  })
  it('is still somebody who has left, with their town as it was', () => {
    const before = residentsOf({ players: [table[0], player('bot', 1, { children: 2 }), table[2]] })
    const after = residentsOf({ players: [table[0], table[2]] }, before)
    expect(streets(after)).toEqual(['ada 0', 'bot 1', 'cy 2'])
    expect(after[1]).toEqual(before[1])
  })
})

it('gives everybody their own town in the nearest place, and the rest in the order of play', () => {
  const all = residentsOf({ players: table })
  const seen = (me: string | null) => all.map(({ street }) => placeOf(street, all, me))
  expect(seen('ada')).toEqual([5, 4, 3])
  expect(seen('bot')).toEqual([3, 5, 4])
  expect(seen('cy')).toEqual([4, 3, 5])
  expect(seen(null)).toEqual([5, 4, 3]) // somebody who watches
})

describe('the seed', () => {
  const outer = [{ kind: 'visit', label: 'x', place: { id: 'bay' } }, { kind: 'dream', label: 'y', dreamId: 'starbonne' }] as unknown as GameState['outer']
  it('is the server’s own as soon as it sends one, even 0', () => {
    expect(townSeed({ outer, townSeed: 41 })).toBe(41)
    expect(townSeed({ outer, townSeed: 0 })).toBe(0)
  })
  it('never goes by the room’s code, nor by a price that changes during the game', () => {
    const seed = townSeed({ outer })
    expect(townSeed({ outer: outer.map((space) => ({ ...space, price: 5, ownerId: 'ada' })), code: 'K7QMR' } as unknown as GameState)).toBe(seed)
    expect(townSeed({ outer: [...outer].reverse() })).not.toBe(seed)
  })
  it('deals six different kinds of town, and not always in one order', () => {
    const dealt = (seed: number) => [0, 1, 2, 3, 4, 5].map((street) => characterOn(street, seed))
    for (let seed = 0; seed < 50; seed++) expect(dealt(seed).toSorted()).toEqual([...CHARACTERS].sort())
    expect(new Set(Array.from({ length: 50 }, (_, seed) => dealt(seed).join())).size).toBeGreaterThan(20)
  })
})

it.each([[1280, 720], [1440, 900], [1920, 1080], [2560, 1080]])('has my own town in the picture while the game is played on a laptop of %i by %i', (width, height) => {
  const insets = insetsFor('game', 'laptop', width, height, false)
  const view = defaultView(width, height, insets)
  const { distance, shiftX, shiftY } = frame(view, width, height, insets)
  const camera = new PerspectiveCamera(FOV, width / height)
  camera.position.set(...view.centre).add(viewDirection(view).multiplyScalar(distance))
  camera.lookAt(...view.centre)
  camera.setViewOffset(width, height, (-shiftX * width) / 2, (shiftY * height) / 2, width, height)
  camera.updateMatrixWorld()
  const [x, y, z] = TOWN_PLACES[placeOf(0, residentsOf({ players: table }), 'ada')].position
  const seen = new Vector3(x, y, z).project(camera)
  const [across, down] = [((seen.x + 1) / 2) * width, ((1 - seen.y) / 2) * height]
  expect(across).toBeGreaterThan(insets.left)
  expect(across).toBeLessThan(width - insets.right)
  expect(down).toBeGreaterThan(insets.top)
  expect(down).toBeLessThan(height - insets.bottom)
})
