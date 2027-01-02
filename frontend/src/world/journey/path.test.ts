import { Euler, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { EARTH } from '../globe/enamel'
import { setLens } from '../planet/planet'
import { type Ball, plotPath, shown, type Sight, sightOf, spotOf } from './path'

const POINTS = Array.from({ length: 200 }, (_, i) => i / 199)
const [WIDE, TALL] = [1440, 900]
const CENTRE = new Vector3(0, 0.806, 1.12)

function looking(position: Vector3, at: Vector3, fov: number, shift: readonly [number, number] = [0, 0], aspect = WIDE / TALL): Sight & { at: Vector3 } {
  const camera = new PerspectiveCamera(fov, aspect)
  camera.position.copy(position)
  camera.lookAt(at)
  return { position, quaternion: camera.quaternion.clone(), fov, shift, at }
}
const seat = looking(new Vector3(-8, 8, 20), new Vector3(0, 0, -1.5), 35, [0.1, -0.06])
const door = looking(new Vector3(24, 3.4, 131), new Vector3(-6, 14, 55), 48)
const ball = (site = shown(seat.position, CENTRE)): Ball => ({ centre: CENTRE, radius: 0.65, site })
const path = plotPath(ball(), seat, door, WIDE / TALL)

/** Where in the picture the place is seen, in dots, by the camera in the place's own axes. */
function dotsOf(at: ReturnType<typeof path.at>) {
  const [x, y] = spotOf(at.at, { position: at.eye.clone().add(at.at), quaternion: at.turn, fov: at.lens.fov, shift: at.lens.shift }, at.lens.aspect)
  return [(x * WIDE) / 2, (y * TALL) / 2]
}

it('begins just as the player sees the board, and ends at the door', () => {
  const { world, lens } = path.at(0)
  expect(world.eye.distanceTo(seat.position)).toBeLessThan(1e-4)
  expect(world.turn.angleTo(seat.quaternion)).toBeLessThan(1e-3)
  expect([lens.fov, ...lens.shift]).toEqual([seat.fov, ...seat.shift])
  const end = path.at(1)
  expect(end.eye.clone().add(end.at).distanceTo(door.position)).toBeLessThan(1e-3)
  expect(end.turn.angleTo(door.quaternion)).toBeLessThan(1e-3)
  expect(end.lens.fov).toBe(door.fov)
})

it('keeps the place within a dot of its line across the picture, all the way', () => {
  const [from, to] = [dotsOf(path.at(0)), dotsOf(path.at(1))]
  for (const share of POINTS) {
    const drift = share * share * (3 - 2 * share)
    dotsOf(path.at(share)).forEach((dot, i) => expect(Math.abs(dot - (from[i] + (to[i] - from[i]) * drift))).toBeLessThan(1))
  }
})

it('comes nearer by the same factor all the way', () => {
  const steps = POINTS.slice(1).map((share, i) => path.at(share).left / path.at(POINTS[i]).left)
  expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.01)
  expect(path.at(0).left * Math.exp(-path.span)).toBeCloseTo(path.at(1).left, 3)
  expect(path.at(path.before(2)).left).toBeCloseTo(path.at(1).left * Math.exp(2), 3)
})

it('looks at the globe and at the planet from the same side, so that one can lie over the other', () => {
  for (const share of POINTS) {
    const { eye, turn, site, world, left } = path.at(share)
    expect(turn.clone().premultiply(site).angleTo(world.turn)).toBeLessThan(left < 2.3 * EARTH ? 1e-3 : 4)
    if (left > 2.3 * EARTH) continue
    const place = new Vector3(0, 0.65, 0).applyQuaternion(site).add(CENTRE)
    expect(eye.clone().applyQuaternion(site).multiplyScalar(0.65 / EARTH).add(place).distanceTo(world.eye)).toBeLessThan(1e-4)
  }
})

it('never rolls, and leans over smoothly', () => {
  let before = path.at(0)
  for (const share of POINTS.slice(1)) {
    const now = path.at(share)
    expect(Math.abs(new Euler().setFromQuaternion(now.turn, 'YXZ').z)).toBeLessThan(1e-6)
    expect(now.turn.angleTo(before.turn)).toBeLessThan(0.05)
    expect(now.world.turn.angleTo(before.world.turn)).toBeLessThan(0.05)
    before = now
  }
})

it.each([[390 / 844], [844 / 390], [21 / 9]])('holds in a window of %f', aspect => {
  const way = plotPath(ball(), looking(seat.position, new Vector3(0, 0, -1.5), 35, [0, 0.2], aspect), { ...door }, aspect)
  for (const share of POINTS) for (const value of [...way.at(share).turn.toArray(), ...way.at(share).world.eye.toArray()]) expect(Number.isFinite(value)).toBe(true)
})

it('shows the place on the near side of the globe, with north upwards, from wherever the board is seen', () => {
  for (const position of [new Vector3(-8, 8, 20), new Vector3(15, 4, -9), new Vector3(0, 20, 1.2)]) {
    const site = shown(position, CENTRE)
    const up = new Vector3(0, 1, 0).applyQuaternion(site)
    expect(up.dot(position.clone().sub(CENTRE).normalize())).toBeGreaterThan(0.6)
    expect(new Vector3(1, 0, 0).applyQuaternion(site).y).toBeCloseTo(0, 6) // east lies level
    expect(new Vector3(0, 0, -1).applyQuaternion(site).y).toBeGreaterThan(0)
  }
})

it('reads and sets a lens the same way', () => {
  const camera = new PerspectiveCamera()
  setLens(camera, { fov: 40, aspect: 1.6, shift: [0.1, -0.05] }, 0.1, 10)
  const sight = sightOf(camera)
  expect(sight.fov).toBe(40)
  expect(sight.shift[0]).toBeCloseTo(0.1)
  expect(sight.shift[1]).toBeCloseTo(-0.05)
  camera.updateMatrixWorld()
  const point = new Vector3(0.4, 0.3, -5)
  const [x, y] = spotOf(point, { ...sight, quaternion: new Quaternion() }, 1.6)
  const seen = point.clone().project(camera)
  expect(x).toBeCloseTo(seen.x)
  expect(y).toBeCloseTo(seen.y)
})

it('climbs over a house right behind the door, gently, and goes its usual way where nothing stands', () => {
  const street = looking(new Vector3(0, 2, 30), new Vector3(0, 8, 0), 50)
  /** A row of houses 20 m high, from so many metres behind the camera on. */
  const row = (behind: number) => (_: number, z: number) => (z > 30 + behind && z < 70 ? 20 : 0)
  const plain = plotPath(ball(), seat, street, WIDE / TALL)
  const level = plotPath(ball(), seat, street, WIDE / TALL, () => -1e6)
  for (const share of POINTS) expect(level.at(share).eye.distanceTo(plain.at(share).eye)).toBe(0)
  for (const behind of [5, 8, 25]) {
    const over = row(behind)
    const way = plotPath(ball(), seat, street, WIDE / TALL, over)
    const near = Array.from({ length: 400 }, (_, i) => way.at(way.before(i * 0.01)))
    for (const { eye, at } of near) expect(eye.y + at.y, `${behind} m behind, ${eye.z.toFixed(1)}`).toBeGreaterThan(over(0, eye.z - 1))
    expect(way.at(1).eye.clone().add(street.at).distanceTo(street.position)).toBeLessThan(1e-3)
    expect(way.at(0).eye.distanceTo(plain.at(0).eye)).toBe(0)
    for (const at of near) expect(Math.abs(new Euler().setFromQuaternion(at.turn, 'YXZ').z)).toBeLessThan(1e-6)
    near.slice(1).forEach((at, i) => expect(at.elevation - near[i].elevation, `${behind} m behind`).toBeLessThan(6.5))
  }
})

it('takes its time over coming down at the very end, where a house stands right behind the door', () => {
  const street = looking(new Vector3(0, 2, 30), new Vector3(0, 8, 0), 50)
  for (const behind of [2, 3, 5]) {
    const way = plotPath(ball(), seat, street, WIDE / TALL, (_, z) => (z > 30 + behind && z < 70 ? 20 : 0))
    for (const often of [0, 0.05, 0.1, 0.5, 4]) expect(way.at(way.before(often)).left / way.at(1).left).toBeCloseTo(Math.exp(often), 4)
    const steps = Array.from({ length: 500 }, (_, i) => way.at(1 - i * 0.01 / way.span))
    steps.slice(1).forEach((at, i) => {
      expect(at.left, `${behind} m behind`).toBeGreaterThan(steps[i].left)
      expect(Math.abs(at.elevation - steps[i].elevation), `${behind} m behind, ${at.left.toFixed(1)} m to go`).toBeLessThan(0.6) // some hundred degrees a second in the game
    })
  }
})

it('takes the way that goes through least where a tower behind the door can be cleared by none, and says how much that is', () => {
  const street = looking(new Vector3(0, 2, 30), new Vector3(0, 8, 0), 50)
  const fly = (over: (x: number, z: number) => number) => plotPath(ball(), seat, street, WIDE / TALL, over)
  const house = (_: number, z: number) => (z > 35 && z < 70 ? 20 : 0)
  expect(fly(house).through(house)).toBe(0)
  expect(plotPath(ball(), seat, street, WIDE / TALL).through(house)).toBeGreaterThan(20) // who is lifted over nothing goes through it
  // so high that no way of 64 degrees or less clears it, near by and further off
  for (const [from, to, high] of [[38, 50, 900], [60, 64, 2000], [300, 340, 9000]]) {
    const tower = (x: number, z: number) => (Math.abs(x) < 400 && z > from && z < to ? high : 0)
    const way = fly(tower)
    const metres = way.through(tower)
    expect(metres, `${from}`).toBeGreaterThan(0)
    // going up early or late, no other goes through less of it: the steepest there is meets its thickness and little more
    expect(metres, `${from}`).toBeLessThan((to - from) * 3.5)
    const steps = Array.from({ length: 400 }, (_, i) => way.at(way.before(i * 0.01)).elevation)
    expect(Math.max(...steps)).toBeLessThanOrEqual(85)
    expect(way.at(1).eye.clone().add(street.at).distanceTo(street.position)).toBeLessThan(1e-3)
  }
})
