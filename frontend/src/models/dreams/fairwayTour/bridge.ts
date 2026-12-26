import { ExtrudeGeometry, Matrix4, Shape, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Random } from '../../sculpt/random'
import { Sculptor } from '../../sculpt/Sculptor'
import { bridgeStone, flags } from './finishes'

/** Half length and half width. The real bridge is about 30 ft by 8 ft by 6 ft; here it keeps those proportions, larger than the clubhouse's scale. */
const HALF = 0.52
const WIDE = 0.135
const SPRING = -0.06
const ARCH = 0.125
const PARAPET = 0.045
/** The parapets stop short, leaving the flagged ramps open at both ends. */
const RAIL = 0.35

/** The hump of the walkway: steep little ramps either side of a gentle crown. */
const deckAt = (x: number) => 0.004 + 0.118 * Math.cos(Math.min(1, Math.abs(x) / HALF) * (Math.PI / 2)) ** 1.25
/** Rubble parapets, highest over the arch and dying into the turf. */
const parapetAt = (x: number) => deckAt(x) + 0.08 * Math.max(0, 1 - (Math.abs(x) / RAIL) ** 5)

/** A slice of the bridge through its length, with the arch cut out of it. */
function slice(top: (x: number) => number, reach: number, pieces: number, curve: number): Shape {
  const shape = new Shape()
  shape.moveTo(-reach, SPRING)
  for (let i = 0; i <= pieces; i++) {
    const x = -reach + (2 * reach * i) / pieces
    shape.lineTo(x, Math.max(top(x), SPRING + 0.005))
  }
  shape.lineTo(reach, SPRING)
  shape.lineTo(ARCH, SPRING)
  for (let i = 0; i <= curve; i++) {
    const angle = (i / curve) * Math.PI
    shape.lineTo(Math.cos(angle) * ARCH, SPRING + Math.sin(angle) * ARCH)
  }
  return shape
}

/** The Swilcan Bridge: one low Roman arch of rough stone, worn flags underfoot and stubby parapets. Its length runs along x. */
export function swilcanBridge(into: Sculptor, place: Matrix4, high: boolean, random: Random): void {
  const s = new Sculptor()
  const pieces = high ? 26 : 13
  const curve = high ? 12 : 6
  const extrude = (shape: Shape, z0: number, z1: number) =>
    s.add(new ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false }), bridgeStone, new Matrix4().setPosition(0, 0, z0))
  extrude(slice(deckAt, HALF, pieces, curve), -WIDE, WIDE)
  for (const side of [-1, 1]) {
    const z = side > 0 ? [WIDE - PARAPET, WIDE + 0.004] : [-WIDE - 0.004, -WIDE + PARAPET]
    const ragged = Array.from({ length: pieces + 1 }, () => (random() - 0.5) * 0.014)
    extrude(slice((x) => parapetAt(x) + ragged[Math.round(((x + RAIL) / (2 * RAIL)) * pieces)] - 0.004, RAIL, pieces, curve), z[0], z[1])
  }

  // rough facing stones, a coped top course and the ring of the arch
  const faces = high ? 3 : 1
  for (const side of [-1, 1]) {
    const face = side * WIDE
    const stone = (x: number, y: number, half: number, tall: number, turn: number) => {
      const matrix = new Matrix4().makeRotationZ(turn).setPosition(x, y, face)
      box(s, [-half, half], [-tall, tall], [-0.012, 0.007 + random() * 0.006], bridgeStone, { bevel: high ? 0.005 : 0, matrix })
    }
    const voussoirs = high ? 11 : 7
    for (let i = 0; i < voussoirs; i++) {
      const angle = ((i + 0.5) / voussoirs) * Math.PI
      stone(Math.cos(angle) * (ARCH + 0.018), SPRING + Math.sin(angle) * (ARCH + 0.018), 0.019, 0.017, angle)
    }
    for (let row = 0; row < faces; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -0.32 + i * 0.08 + (row % 2) * 0.045 + (random() - 0.5) * 0.02
        const y = parapetAt(x) - 0.022 - row * 0.043
        const clear = Math.hypot(x, y - SPRING) > ARCH + 0.055
        if (Math.abs(x) < RAIL - 0.03 && y > 0.012 && clear) stone(x, y, 0.029 + random() * 0.009, 0.015 + random() * 0.004, (random() - 0.5) * 0.1 - x * 0.35)
      }
    }
    const caps = high ? 13 : 7
    for (let i = 0; i < caps; i++) {
      const x = -0.32 + (0.64 * i) / (caps - 1)
      const rise = parapetAt(x)
      const turn = Math.atan2(parapetAt(x + 0.02) - parapetAt(x - 0.02), 0.04)
      const matrix = new Matrix4().makeRotationZ(turn).setPosition(x, rise, face - side * PARAPET * 0.5)
      const half = 0.32 / caps
      box(s, [-half, half], [-0.012, 0.009 + random() * 0.007], [-0.027, 0.027], bridgeStone, { bevel: high ? 0.006 : 0, matrix })
    }
  }

  // the flags, worn pale down the middle
  const rows = high ? 15 : 8
  for (let i = 0; i < rows; i++) {
    const x = -HALF + ((i + 0.5) * 2 * HALF) / rows
    const turn = Math.atan2(deckAt(x + 0.02) - deckAt(x - 0.02), 0.04)
    const split = (random() - 0.5) * 0.08
    const wide = Math.abs(x) > RAIL ? WIDE + 0.02 * ((Math.abs(x) - RAIL) / 0.1) : WIDE - PARAPET
    const matrix = new Matrix4().makeRotationZ(turn).setPosition(x, deckAt(x), 0)
    const half = HALF / rows / Math.cos(turn) - 0.003
    for (const [z0, z1] of [[-wide, split - 0.002], [split + 0.002, wide]]) {
      box(s, [-half, half], [-0.01, 0.006 + random() * 0.003], [z0, z1], flags, { matrix })
    }
  }
  into.append(s, place)
}

export const BRIDGE_AT = new Vector3(0.2, 0.175, 0.9)
