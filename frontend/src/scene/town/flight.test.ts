import { PerspectiveCamera, Vector3 } from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { loan } from '../camera/loan'
import type { Block, Grounds, Island } from './beacon/grounds'
import { CameraCoach } from './Coach'
import { ANGLES, isBlocked, leanTowards, onTheWay, type Pose, poseOf, sightOf, WAY } from './flight'
import type { Trip } from './visits'

const ROOM = { width: 1440, height: 900, insets: { top: 64, right: 352, bottom: 128, left: 0 } }
const ISLAND: Island = { at: new Vector3(-26, 0, -11.5), turn: 1.15, reach: 5.5, high: 3 }
const BLOCK: Block = { at: new Vector3(-25, 0.3, -11), turn: 1.4, wide: 1.2, deep: 1.1, high: 1.7 }
const HOME: Pose = { position: new Vector3(-8, 8, 18), target: new Vector3(), shiftX: 0.2, shiftY: 0.1 }
const flat = () => 0

/** Where a point comes in the picture, -1 to 1 each way. */
function inPicture({ position, target, shiftX, shiftY }: Pose, point: Vector3, { width, height } = ROOM) {
  const camera = new PerspectiveCamera(44, width / height, 0.1, 500)
  camera.position.copy(position)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const seen = point.clone().project(camera)
  return { x: seen.x + shiftX, y: seen.y + shiftY, z: seen.z }
}

describe('from where a block is seen', () => {
  it.each(ANGLES.map(({ name }, i) => [name, i] as const))('%s has it in the clear part of the window', (_, i) => {
    const sight = sightOf(ISLAND, BLOCK, i - 1, ROOM, flat)
    expect(sight.angle).toBe(i)
    const { x, y, z } = inPicture(poseOf(sight, ROOM), new Vector3(BLOCK.at.x, 1, BLOCK.at.z))
    expect(z).toBeLessThan(1)
    expect(Math.abs(y)).toBeLessThan(0.8)
    expect(x).toBeGreaterThan(-1)
    expect(x).toBeLessThan(1 - (2 * ROOM.insets.right) / ROOM.width)
  })

  it('takes the seven in turn, and never one twice running', () => {
    let last: number | null = null
    const taken = Array.from({ length: 14 }, () => (last = sightOf(ISLAND, BLOCK, last, ROOM, flat).angle))
    expect(new Set(taken).size).toBe(7)
    expect(taken.every((angle, i) => i === 0 || angle !== taken[i - 1])).toBe(true)
  })

  it('is raised, or goes round, until nothing stands in between', () => {
    // a tall wall right across the front
    const wall = (x: number, z: number) => { const [dx, dz] = [x - BLOCK.at.x, z - BLOCK.at.z]; const out = dx * Math.sin(BLOCK.turn) + dz * Math.cos(BLOCK.turn); return out > 0.5 && out < 0.8 ? 1.4 : 0 }
    const { position, target } = poseOf(sightOf(ISLAND, BLOCK, null, ROOM, wall), ROOM)
    expect(isBlocked(position, target, wall)).toBe(false)
    expect(position.y).toBeGreaterThan(BLOCK.high)
  })
})

it.each([[ROOM], [{ width: 390, height: 844, insets: { top: 60, right: 0, bottom: 400, left: 0 } }]])('leans towards another town with the board still in the picture', (room) => {
  for (const [x, z] of [[-26, -11.5], [-22.5, -26], [-9, -33.5], [6.5, -35], [20.5, -28], [25, -13.5]]) {
    const pose = leanTowards({ ...HOME, shiftX: 0, shiftY: 0 }, { ...ISLAND, at: new Vector3(x, 0, z) }, room)
    for (const point of [new Vector3(x, 0.5, z), new Vector3()]) {
      const seen = inPicture(pose, point, room)
      expect(Math.max(Math.abs(seen.x), Math.abs(seen.y))).toBeLessThan(1)
      expect(seen.z).toBeLessThan(1)
    }
  }
})

it('begins and ends where it should', () => {
  const there = poseOf(sightOf(ISLAND, BLOCK, null, ROOM, flat), ROOM)
  expect(onTheWay(HOME, there, 0).position.distanceTo(HOME.position)).toBeLessThan(1e-6)
  expect(onTheWay(HOME, there, 1).position.distanceTo(there.position)).toBeLessThan(1e-6)
})

describe('the camera on its way', () => {
  afterEach(() => { loan.lent = false })
  const trip = (more: Partial<Trip> = {}): Trip => ({ playerId: 'me', block: 3, manner: 'full', why: 'mine', seconds: 5, ...more })
  const setUp = () => {
    const camera = new PerspectiveCamera(44, 1.6, 0.5, 500)
    camera.position.set(-8, 8, 18)
    camera.setViewOffset(1440, 900, -100, 40, 1440, 900)
    const ground: Grounds = { island: (id) => (id === 'me' ? ISLAND : null), block: () => BLOCK, piece: () => null }
    const coach = new CameraCoach(camera, () => ({ target: new Vector3(0, 0, 0) }), ground)
    Object.assign(coach.room, ROOM)
    const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds / 0.05); i++) coach.step(0.05, false) }
    const isHome = () => !loan.lent && !coach.isOut && camera.position.distanceTo(new Vector3(-8, 8, 18)) < 1e-6 && Math.abs(camera.view!.offsetX + 100) < 1e-6 && Math.abs(camera.view!.offsetY - 40) < 1e-6
    return { camera, coach, run, isHome, ground }
  }

  it('borrows the board\'s camera for the whole way and gives it back as it was', () => {
    const { coach, camera, run, isHome } = setUp()
    expect(coach.go(trip(), false)).toBe(true)
    expect(loan.lent).toBe(true)
    run(WAY.there + 1)
    expect(coach.stage).toBe('staying')
    expect(camera.position.distanceTo(BLOCK.at)).toBeLessThan(9)
    expect(coach.hasBeenWith('me')).toBeCloseTo(WAY.there + 1)
    coach.goHome({ hurry: false, jump: false, pauses: false })
    expect(coach.hasBeenWith('me')).toBe(0)
    run(WAY.home + 0.1)
    expect(isHome()).toBe(true)
  })

  it('stops on the way home the first time and never again', () => {
    const { coach, camera, run, isHome } = setUp()
    for (const stage of ['pausing', 'home']) {
      coach.go(trip(), false)
      run(2)
      coach.goHome({ hurry: false, jump: false, pauses: true })
      expect(coach.stage).toBe(stage)
      if (stage === 'pausing') {
        run(2)
        expect(camera.getWorldDirection(new Vector3()).angleTo(BLOCK.at.clone().sub(camera.position))).toBeLessThan(0.1) // the town is still what it looks at
      }
      run(7)
      expect(isHome()).toBe(true)
    }
  })

  it('hurries when something at the table calls, from wherever it is', () => {
    const { coach, run, isHome } = setUp()
    coach.go(trip(), false)
    run(0.7)
    coach.goHome({ hurry: true, jump: false, pauses: true })
    run(WAY.called + 0.1)
    expect(isHome()).toBe(true)
  })

  it('is no later for being hurried twice, or when it is nearly home', () => {
    for (const late of [0.4, 1]) {
      const { coach, run, isHome } = setUp()
      coach.go(trip(), false)
      run(3)
      coach.goHome({ hurry: false, jump: false, pauses: false })
      run(late)
      for (let i = 0; i < 6; i++) { coach.goHome({ hurry: true, jump: false, pauses: false }); run(0.05) }
      run(WAY.called - 0.25)
      expect(isHome()).toBe(true)
    }
  })

  it('makes room for a building that is much higher than what was there', () => {
    const { coach, camera, run, ground } = setUp()
    ground.block = () => ({ ...BLOCK, high: 0.6 })
    coach.go(trip(), false)
    run(0.5)
    ground.block = () => ({ ...BLOCK, high: 3.6 })
    run(3)
    camera.updateMatrixWorld()
    const top = new Vector3(BLOCK.at.x, 3.6, BLOCK.at.z).project(camera)
    expect(Math.abs(top.y)).toBeLessThan(0.95)
  })

  it('counts as moving on the way, and not while somebody stays', () => {
    const { coach, run } = setUp()
    expect(coach.isMoving).toBe(false)
    coach.go(trip({ why: 'asked' }), false)
    expect(coach.isMoving).toBe(true)
    run(WAY.there + 0.1)
    expect([coach.isOut, coach.isMoving]).toEqual([true, false])
    coach.goHome({ hurry: false, jump: false, pauses: false })
    expect(coach.isMoving).toBe(true)
  })

  it('jumps there and back with reduced motion', () => {
    const { coach, run, isHome } = setUp()
    coach.go(trip({ why: 'asked' }), true)
    run(0.05)
    expect(coach.stage).toBe('staying')
    coach.goHome({ hurry: false, jump: true, pauses: false })
    run(0.05)
    expect(isHome()).toBe(true)
  })

  it('stays at the board when a journey has the camera, or there is no town', () => {
    const { coach } = setUp()
    expect(coach.go(trip({ playerId: 'bea' }), false)).toBe(false)
    loan.lent = true
    expect(coach.go(trip(), false)).toBe(false)
    expect(coach.isOut).toBe(false)
  })
})
