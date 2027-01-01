import { CapsuleGeometry, Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { merged } from '../../kit/merge'
import type { Point } from '../../kit/building/Faces'
import { figure } from '../../kit/people/figure'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'
import { BRONZE } from './house'
import { FLOOR, VISITOR } from './measures'

const KEEP = ['position', 'normal']

/** The visitor who walks past: a hat, a rucksack, and eyes for everything but the house. There is another of them in the glass. */
function visitor({ to, at }: Work) {
  const [{ u, v }, turn] = [VISITOR, 0.8] // away from the steps, where the glass beside the opening has room for two
  const stand = { at: [u, at(u, v) + 0.05, v] as const, turn }
  const about = { name: 'visitor', frame: 'building', casts: true, receives: true } as const
  const body = figure('walk')
  for (const [part, colour, finish] of [['coats', '#6f6a57', 'cloth'], ['legs', '#4b4439', 'cloth'], ['heads', '#c99a78', 'skin']] as const) to.crowd(to.shape(`visitor ${part}`, () => body[part]), [{ ...stand, colour: new Color(colour) }], { ...about, finish })
  const pack = merged([new CapsuleGeometry(0.15, 0.3, 3, 10).scale(1.15, 1, 0.72).translate(0, 1.2, -0.21), new CapsuleGeometry(0.07, 0.3, 3, 8).rotateZ(Math.PI / 2).translate(0, 1.5, -0.22), new CapsuleGeometry(0.07, 0.16, 2, 8).scale(1.5, 1, 0.7).translate(0, 1.08, -0.34)])
  to.crowd(to.shape('visitor pack', () => fromGeometry(pack, KEEP)), [{ ...stand, colour: new Color('#56594c') }], { ...about, finish: 'cloth' })
  const hat = merged([new CylinderGeometry(0.235, 0.245, 0.018, 18).translate(0, 1.7, 0), new CylinderGeometry(0.105, 0.128, 0.12, 14).translate(0, 1.765, 0), new SphereGeometry(0.105, 12, 4, 0, 6.3, 0, 1.3).scale(1, 0.35, 1).translate(0, 1.82, 0)])
  to.crowd(to.shape('visitor hat', () => fromGeometry(hat, KEEP)), [{ ...stand, colour: new Color('#a3927a') }], { ...about, finish: 'cloth' })
}

/** Whoever lives here, in a low round chair under the lamp, with a good book. */
function reader({ to }: Work) {
  const [u, v] = [-1.95, 1.1]
  const chair = merged([
    new CylinderGeometry(0.44, 0.4, 0.24, 18).translate(0, 0.3, 0), new TorusGeometry(0.42, 0.11, 8, 16, Math.PI * 1.15).rotateX(Math.PI / 2).rotateY(Math.PI * 1.075).translate(0, 0.62, 0),
    new CylinderGeometry(0.46, 0.43, 0.42, 16, 1, true, Math.PI * 0.45, Math.PI * 1.1).translate(0, 0.52, 0), new CylinderGeometry(0.05, 0.05, 0.2, 8).translate(0, 0.1, 0),
  ])
  const stand = { at: [u, FLOOR, v] as const, turn: -0.5 }
  const about = { name: 'reader', frame: 'building', receives: true } as const
  const limb = (a: Point, b: Point, r: number) => {
    const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const long = Math.hypot(x, y, z)
    return new CapsuleGeometry(r, long, 2, 8).rotateX(Math.acos(y / long)).rotateY(Math.atan2(x, z)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  }
  const jumper = merged([limb([0, 0.56, -0.12], [0, 0.94, -0.2], 0.155), limb([-0.2, 0.98, -0.18], [-0.27, 0.74, 0.02], 0.052), limb([0.2, 0.98, -0.18], [0.27, 0.74, 0.02], 0.052), limb([-0.27, 0.74, 0.02], [-0.1, 0.82, 0.24], 0.045), limb([0.27, 0.74, 0.02], [0.1, 0.82, 0.24], 0.045)])
  const legs = merged([limb([-0.1, 0.5, 0], [-0.13, 0.52, 0.42], 0.075), limb([0.1, 0.5, 0], [0.04, 0.58, 0.44], 0.075), limb([-0.13, 0.5, 0.44], [-0.13, 0.08, 0.5], 0.055), limb([0.04, 0.56, 0.44], [-0.12, 0.3, 0.72], 0.055)])
  const head = merged([new SphereGeometry(0.108, 12, 9).scale(0.88, 1.15, 0.98).translate(0, 1.24, -0.12), new CylinderGeometry(0.05, 0.055, 0.12, 8).translate(0, 1.1, -0.15), new SphereGeometry(0.045, 6, 5).translate(-0.1, 0.83, 0.25), new SphereGeometry(0.045, 6, 5).translate(0.1, 0.83, 0.25)])
  const hair = new SphereGeometry(0.118, 12, 8, 0, Math.PI * 2, 0, 1.75).rotateX(-0.5).scale(0.94, 1.1, 1).translate(0, 1.26, -0.14)
  const book = merged([-1, 1].map((side) => new CylinderGeometry(0.14, 0.14, 0.012, 4, 1).rotateY(Math.PI / 4).scale(0.78, 1, 1.05).rotateZ(side * 0.34).translate(side * 0.075, 0.9, 0.25)))
  for (const [name, shape, colour] of [['chair', chair, '#9c5a36'], ['jumper', jumper, '#4c6a72'], ['legs', legs, '#3a342f'], ['head', head, '#c08d6a'], ['hair', hair, '#3a2a20'], ['book', book, '#efe5cf']] as const) {
    to.crowd(to.shape(`reader ${name}`, () => {
      const made = fromGeometry(shape, KEEP)
      return { ...made, attributes: { ...made.attributes, color: { array: new Float32Array(made.attributes.position.array.length).fill(1), size: 3 } } }
    }), [{ ...stand, colour: new Color(colour) }], { ...about, finish: 'inside' })
  }
}

/** A dusty pick-up, left where the track ends, behind stones. */
function pickUp({ k, at }: Work) {
  const [u, v] = [58, 34]
  const y = at(u, v) + 0.1
  k.group = 'own pick-up'
  const [body, glass, rubber] = ['#7d8a86', '#20262a', '#1b1a19']
  const side = (s: number): Point[] => [[u - 2.6, y + 0.45, v + s], [u + 2.6, y + 0.45, v + s], [u + 2.6, y + 1.02, v + s], [u - 2.6, y + 1.05, v + s]]
  const [a, b] = [side(0.92), side(-0.92)]
  k.quad('gloss', a[0], a[1], a[2], a[3], body)
  k.quad('gloss', b[1], b[0], b[3], b[2], body)
  for (const [i, j] of [[1, 2], [3, 0]]) k.quad('gloss', a[i], b[i], b[j], a[j], body)
  k.quad('gloss', [u - 2.6, y + 1.05, v + 0.92], [u - 1.1, y + 1.12, v + 0.9], [u - 1.1, y + 1.12, v - 0.9], [u - 2.6, y + 1.05, v - 0.92], body)
  k.box('gloss', [u + 0.75, y + 0.7, v - 0.84], [u + 2.5, y + 0.74, v + 0.84], '#3a3a38')
  const [lo, hi] = [y + 1.05, y + 1.72]
  const cab = (s: number): Point[] => [[u - 1.2, lo, v + s * 0.9], [u + 0.72, lo, v + s * 0.9], [u + 0.6, hi, v + s * 0.74], [u - 0.55, hi, v + s * 0.74]]
  const [p, q] = [cab(1), cab(-1)]
  k.quad('gloss', p[0], p[1], p[2], p[3], glass)
  k.quad('gloss', q[1], q[0], q[3], q[2], glass)
  k.quad('gloss', p[3], p[2], q[2], q[3], body)
  k.quad('gloss', q[0], p[0], p[3], q[3], glass)
  k.quad('gloss', p[1], q[1], q[2], p[2], glass)
  for (const along of [-1.65, 1.6]) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const [f, g] = [i / 12 * Math.PI * 2, (i + 1) / 12 * Math.PI * 2]
    const rim = (t: number, out: number): Point => [u + along + Math.cos(t) * 0.39, y + 0.36 + Math.sin(t) * 0.39, v + s * out]
    k.quad('gloss', rim(f, 0.95), rim(g, 0.95), rim(g, 0.7), rim(f, 0.7), rubber)
    k.tri('gloss', [u + along, y + 0.36, v + s * 0.96], rim(f, 0.95), rim(g, 0.95), i % 2 ? '#55534f' : BRONZE)
  }
}

export function life(work: Work) {
  visitor(work)
  reader(work)
  if (work.whole) pickUp(work)
}
