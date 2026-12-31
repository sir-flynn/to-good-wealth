import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { buildLitIcon, RING_NAMES } from '../../scene/board/geometry'
import { defaultView, frame, viewDirection } from '../../scene/camera/framing'
import { insetsFor } from '../../scene/camera/insets'
import { clearOfBand, clearOfHoop } from '../../scene/globe/globeMath'
import { PLINTH_TOP } from '../../scene/globe/standGeometry'
import { GLOBE } from '../../scene/layout'
import { ringCount } from '../../scene/spaces'
import type { Layout } from '../../ui/useLayout'
import { BAND, buildBand, buildMetal, HOOP } from './stand'

const MIDDLE = GLOBE.centre / GLOBE.radius
/** How far out the head of a pin reaches, with the heads that stand for many places. */
const PIN_TOP = 1.13 + 0.024 * 1.8

const reach = (away: (x: number, y: number, z: number) => number, close: boolean) => [buildBand(close), buildMetal(close)].map(({ attributes: { position } }) =>
  Math.max(...Array.from({ length: position.count }, (_, i) => away(position.getX(i), position.getY(i), position.getZ(i)))))

it.each([true, false])('rests on its steps, no wider than they are (close: %s)', close => {
  expect(Math.max(...reach((_, y) => -y, close))).toBeCloseTo(MIDDLE - PLINTH_TOP, 4)
  expect(Math.max(...reach((x, _, z) => Math.hypot(x, z), close))).toBeLessThan(1.32)
})

const WINDOWS: [Layout, number, number][] = [['laptop', 1440, 900], ['laptop', 1280, 720], ['laptop', 2560, 1080], ['landscape', 844, 390], ['portrait', 390, 844]]

it.each(WINDOWS)('hides no part of any icon on a %s of %d by %d', (layout, width, height) => {
  const insets = insetsFor('game', layout, width, height, false)
  const view = defaultView(width, height, insets)
  const eye = viewDirection(view).multiplyScalar(frame(view, width, height, insets).distance)
  const skin = new MeshBasicMaterial({ side: DoubleSide })
  const parts = [new Mesh(buildBand(false), skin), new Mesh(buildMetal(false), skin)]
  for (const part of parts) {
    part.position.set(GLOBE.position[0], GLOBE.centre, GLOBE.position[2])
    part.scale.setScalar(GLOBE.radius)
    part.updateMatrixWorld()
  }
  const ball = new Vector3(GLOBE.position[0], GLOBE.centre, GLOBE.position[2])
  const hidden = RING_NAMES.flatMap(ring => Array.from({ length: ringCount(ring) }, (_, i) => `${ring} ${i}`).filter((_, i) => {
    const corners = buildLitIcon(ring, i).attributes.position
    return Array.from({ length: corners.count }, (_, k) => new Vector3().fromBufferAttribute(corners, k)).some(corner => {
      const ray = new Raycaster(corner, eye.clone().sub(corner).normalize())
      const miss = ray.ray.distanceToPoint(ball) / GLOBE.radius
      return miss < 1 || (miss < 1.5 && ray.intersectObjects(parts).length > 0)
    })
  }))
  expect(hidden).toEqual([])
})

it('has every pin out of sight before it reaches the band', () => {
  const highest = BAND.top[1] + 0.03
  for (let y = -1; y <= 1; y += 0.005) {
    const top = 1 + (PIN_TOP - 1) * clearOfBand(new Vector3(0, y, 1))
    if (y * top < highest) expect(top, `a pin at ${y}`).toBeLessThan(1.045)
  }
})

it('has every pin short enough to pass within the hoop', () => {
  for (let z = -0.3; z <= 0.3; z += 0.005) {
    const share = clearOfHoop(new Vector3(0, 1, z))
    const top = 1 + (PIN_TOP - 1) * share
    // as wide as the head of the pin is there
    if (Math.abs(z) * top < HOOP.tube + 0.043 * share) expect(top, `a pin at ${z}`).toBeLessThan(HOOP.radius - HOOP.tube)
  }
})
