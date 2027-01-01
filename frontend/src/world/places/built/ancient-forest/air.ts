import { shapeOf, values } from '../../kit/shape'
import type { Grove } from './grove'
import { inHall, spot, SUN } from './measures'

const RAD = Math.PI / 180

/** The wood that goes on behind what we have built, painted on a round wall. Nobody sees it from above the trees. */
function wall({ share, floor, work: { to } }: Grove) {
  const [position, metres, index] = [[], [], []] as number[][]
  const pieces = 40
  for (let i = 0; i <= pieces; i++) {
    const [u, v] = spot(share.wall, i / pieces * 360)
    for (const y of [-2, share.wall * 1.15]) {
      position.push(u, floor(u, v) + y, v)
      metres.push(i / pieces * share.wall * 6.283, y)
    }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  to.add(shapeOf({ position: values(position, 3), metres: values(metres, 2) }, index), { name: 'forest beyond', frame: 'building', finish: 'beyond' })
}

/** Where the sun comes down through the crowns into the mist: metres along the hall and to its right, and how wide. */
const SHAFTS: readonly (readonly [along: number, right: number, wide: number])[] = [[-3, -3.5, 1.1], [3, 2, 1.6], [6, -3, 0.9], [9, 5, 1.3], [14, -1, 1.7], [20, -6, 1.4], [24, 3, 1.8], [-9, 5, 0.8], [17, 9, 1.2], [30, -3, 2]]
function shafts({ floor, work: { to } }: Grove) {
  const [position, across, index] = [[], [], []] as number[][]
  const [su, sv] = [Math.sin(SUN.bearing * RAD), -Math.cos(SUN.bearing * RAD)]
  const long = 26
  SHAFTS.forEach(([along, right, wide], n) => {
    const [u, v] = inHall(along, right)
    const y = floor(u, v)
    for (const [t, side] of [[0, -1], [0, 1], [1, 1], [1, -1]]) {
      const out = long * t * Math.cos(SUN.up * RAD)
      position.push(u + su * out, y + long * t * Math.sin(SUN.up * RAD), v + sv * out)
      across.push(side, t, wide)
    }
    index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3)
  })
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }, index), { name: 'forest shafts', frame: 'building', finish: 'shafts' })
}

/** It rained in the night, and the moss still drips. */
function drops({ random: chance, floor, work: { to } }: Grove) {
  const random = chance(77)
  const [position, across, index] = [[], [], []] as number[][]
  for (let n = 0; n < 150; n++) {
    const [u, v] = inHall((random() - 0.62) * 52, (random() - 0.5) * 24)
    const [y, seed] = [floor(u, v) + 4 + random() * 8, random()]
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(u, y, v)
      across.push(a, b, seed)
    }
    index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }, index), { name: 'forest drops', frame: 'building', finish: 'drops' })
}

export function air(grove: Grove) {
  wall(grove)
  shafts(grove)
  if (grove.share.layers > 2) drops(grove)
}
