import { PerspectiveCamera } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { budgetFor } from '../celebrations/budget'
import { perform } from '../celebrations/shows/perform'
import { Stage } from '../celebrations/stage/Stage'
import { isMoving } from './leases'

beforeEach(() => { vi.useFakeTimers({ now: 0 }) })
afterEach(() => { vi.useRealTimers() })

it('draws a show at full speed from its first moment to its last, and then rests', () => {
  const stage = new Stage(new PerspectiveCamera(), budgetFor('high'), { bloom: true, reflection: false }, { lamps: { value: 1 }, stars: { value: 0 } })
  expect(isMoving()).toBe(false)
  stage.after(12, () => {})
  expect(isMoving()).toBe(true)
  for (let ms = 0; ms < 12_000; ms += 100) {
    vi.advanceTimersByTime(100)
    expect(isMoving()).toBe(true)
    stage.advance(0.1)
  }
  stage.advance(0.1)
  expect(stage.group.visible).toBe(false)
  vi.advanceTimersByTime(600)
  expect(isMoving()).toBe(false)
  stage.dispose()
})

it('keeps full speed while a stage comes up, is spoken on and goes down', () => {
  const stage = new Stage(new PerspectiveCamera(), budgetFor('high'), { bloom: true, reflection: false }, { lamps: { value: 1 }, stars: { value: 0 } })
  perform(stage, { kind: 'speech', spot: { ring: 'outer', pos: 14 }, colour: '#9DB8AE', phrases: 6, mine: true })
  let moved = 0
  for (let ms = 0; stage.group.visible && ms < 20_000; ms += 100) {
    vi.advanceTimersByTime(100)
    if (stage.rostrum.group.visible) {
      expect(isMoving()).toBe(true)
      moved++
    }
    stage.advance(0.1)
  }
  expect(moved).toBeGreaterThan(70)
  vi.advanceTimersByTime(600)
  expect(isMoving()).toBe(false)
  stage.dispose()
})

// These can only be drawn in a browser, so this reads them instead: one that said nothing would move at half speed.
const SOURCES = import.meta.glob<string>(['../**/*.{ts,tsx}', '../../models/**/*.tsx'], { query: '?raw', import: 'default', eager: true })

it.each([
  ['../pieces/MovingPiece.tsx', 'piece'], ['../dice/Dice.tsx', 'dice'], ['../globe/Globe.tsx', 'globe'], ['../globe/LitPin.tsx', 'pin'],
  ['../../models/dreams/DreamModel.tsx', 'dream'], ['../../models/landmarks/PillarBox.tsx', 'landmark'], ['./useCameraMoving.ts', 'camera'],
  ['../world/World.tsx', 'journey'], ['../town/Towns.tsx', 'town'], ['../town/TownLife.tsx', 'town life'],
])('%s says in every picture whether it is moving', (file, what) => {
  expect(SOURCES[file]).toContain(`const tell = useMoving('${what}')`)
  const everyPicture = SOURCES[file].split('useFrame((')[1]
  expect(everyPicture).toMatch(/^ +tell\(.+\)$/m)
})

it('has the picture listen to all of them, and to the camera', () => {
  expect(SOURCES['./Pace.tsx']).toMatch(/^ +useCameraMoving\(\)$/m)
  expect(SOURCES['./Pace.tsx']).toContain('pacer.tick(now, isMoving(), thrift.busy)')
})
