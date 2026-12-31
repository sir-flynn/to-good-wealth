import type { Bag, Point } from './bag'
import type { Dice } from './dice'
import type { House } from './house'
import { IRON, K, PALE, POT, ink, plain, tint, type Ink } from './inks'
import { opening, slab, type Side } from './openings'
import { OPENING } from './inks'

/** One slope of a roof, from its eaves (a to b) up to its ridge (c to d), with the thickness of its edge. */
export function slope(bag: Bag, a: Point, b: Point, c: Point, d: Point, by: Ink, edge: Ink, thick = 0.2) {
  const [along, up] = [Math.hypot(b[0] - a[0], b[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])]
  const inset = (along - Math.hypot(c[0] - d[0], c[2] - d[2])) / 2
  bag.quad(a, b, c, d, by, [[0, 0], [along, 0], [along - inset, up], [inset, up]])
  if (!bag.shows(thick * 2.6)) return
  const low = ([x, y, z]: Point): Point => [x, y - thick, z]
  bag.quad(low(a), low(b), b, a, edge)
  bag.quad(low(d), low(a), a, d, edge)
  bag.quad(low(b), low(c), c, b, edge)
  bag.quad(low(b), low(a), low(d), low(c), tint(edge, 0.6))
}

export function chimney(bag: Bag, x: number, z: number, from: number, to: number, by: Ink, pots = 2, along = true) {
  const [a, c] = along ? [0.55, 0.38] : [0.38, 0.55]
  bag.box([x - a, x + a], [from, to], [z - c, z + c], by, bag.shows(1.2) ? 'b' : 'bk')
  if (!bag.shows(0.9)) return
  bag.box([x - a - 0.1, x + a + 0.1], [to - 0.18, to + 0.04], [z - c - 0.1, z + c + 0.1], tint(by, 0.8), 'b')
  for (let i = 0; i < pots; i++) {
    const u = (i - (pots - 1) / 2) * 0.46
    bag.lathe(x + (along ? u : 0), z + (along ? 0 : u), [[0.14, to], [0.11, to + 0.5], [0.15, to + 0.52], [0, to + 0.5]], POT, 6)
  }
}

export function dormer(bag: Bag, x: number, y: number, z: number, trim: string, roof: Ink, wall: Ink, pitch: number) {
  const [w, h, r] = [0.68, 1.45, 0.55]
  const deep = Math.min(2.6, (h + 0.35) / pitch)
  bag.box([x - w, x + w], [y - 0.3, y + h], [z - deep, z], wall, 'tbk')
  bag.triangle([x - w, y + h, z], [x + w, y + h, z], [x, y + h + r, z], wall)
  slope(bag, [x + w + 0.16, y + h - 0.1, z + 0.16], [x + w + 0.16, y + h - 0.1, z - deep], [x, y + h + r, z - deep - 0.4], [x, y + h + r, z + 0.16], roof, PALE, 0.1)
  slope(bag, [x - w - 0.16, y + h - 0.1, z - deep], [x - w - 0.16, y + h - 0.1, z + 0.16], [x, y + h + r, z + 0.16], [x, y + h + r, z - deep - 0.4], roof, PALE, 0.1)
  opening(bag, { long: 2 * w, at: (s, v, out = 0) => [x + s, v, z + out] }, 0, y + 0.05, 0.92, h - 0.15, OPENING.casement, trim, 0.06, Math.abs(x * 5 + z) % 60)
}

/** Puts the roof on a house whose walls stop at `eaves`. Returns the height of its top. */
export function roofOver(bag: Bag, house: House, eaves: number, sides: Record<'front' | 'back' | 'left' | 'right', Side>, wall: Ink, r: Dice): number {
  const { wide, deep, form, roof, trim, door, pitch, party: [left, right], dormers = 0, chimneys = true } = house
  const [x0, x1, H] = [-wide / 2, wide / 2, eaves]
  const edge = plain(form === 'step' || form === 'flat' ? '#b8a6ae' : '#e2d5d4')
  const over = 0.38
  const bare = { ...wall, info: [0, 0, wall.info[2], 0] as const }
  const stack = ink(K.brick, wall.kind === K.brick ? '#8d5248' : '#b08a80')
  const walls = (draw: () => void) => bag.as('walls', draw)
  switch (form) {
    case 'eaves': {
      const [up, low] = [(deep / 2) * pitch, H - over * pitch]
      const [a, b] = [x0 - (left ? 0 : 0.28), x1 + (right ? 0 : 0.28)]
      walls(() => {
        bag.triangle([x0, H, -deep], [x0, H, 0], [x0, H + up, -deep / 2], bare)
        bag.triangle([x1, H, 0], [x1, H, -deep], [x1, H + up, -deep / 2], bare)
      })
      slope(bag, [a, low, over], [b, low, over], [b, H + up, -deep / 2], [a, H + up, -deep / 2], roof, edge)
      slope(bag, [b, low, -deep - over], [a, low, -deep - over], [a, H + up, -deep / 2], [b, H + up, -deep / 2], roof, edge)
      bag.box([a, b], [H + up - 0.06, H + up + 0.14], [-deep / 2 - 0.16, -deep / 2 + 0.16], tint(roof.kind === K.tile ? { ...roof, kind: K.plain } : plain('#6a5a70'), 0.85))
      if (chimneys) {
        if (!right || r.chance(0.8)) chimney(bag, x1 - 0.65, -deep / 2 + (r.chance(0.5) ? 0 : 0.7), H + up * 0.6, H + up + 1.35, stack, r.chance(0.4) ? 3 : 2, false)
        if (wide > 7.5 || r.chance(0.3)) chimney(bag, x0 + 0.65, -deep / 2, H + up * 0.6, H + up + 1.35, stack, 2, false)
      }
      for (let i = 0; i < dormers; i++) dormer(bag, ((i + 0.5) * wide) / dormers + x0, H + 0.55, -0.75, trim, roof, bare, pitch)
      return H + up
    }
    case 'gable': case 'step': case 'bell': case 'hoist': {
      const [up, low] = [(wide / 2) * pitch, H - over * pitch]
      const front = form === 'gable' || form === 'hoist' ? 0.34 : -0.3
      const plainFront = front > 0
      walls(() => {
        if (plainFront) bag.triangle([x0, H, 0], [x1, H, 0], [0, H + up, 0], bare)
        bag.triangle([x1, H, -deep], [x0, H, -deep], [0, H + up, -deep], bare)
      })
      const [a, b] = [x0 - (left ? 0.02 : over), x1 + (right ? 0.02 : over)]
      slope(bag, [b, low, front], [b, low, -deep - 0.25], [0, H + up, -deep - 0.25], [0, H + up, front], roof, edge)
      slope(bag, [a, low, -deep - 0.25], [a, low, front], [0, H + up, front], [0, H + up, -deep - 0.25], roof, edge)
      let top = H + up
      if (form === 'step') {
        const [steps, rise] = [4, up + 0.9]
        top = H + rise
        for (let i = 0; i < steps; i++) {
          const half = (wide / 2) * (1 - i / steps) - 0.02
          const [ya, yb] = [H + (rise * i) / steps - (i ? 0 : 0.4), H + (rise * (i + 1)) / steps]
          walls(() => bag.box([-half, half], [ya, yb], [-0.42, 0.03], bare, bag.shows(0.7) ? 'b' : 'bk'))
          for (const s of [-1, 1]) {
            const [p, q] = [s * half, s * (half - wide / 2 / steps - 0.06)]
            bag.box([Math.min(p, q), Math.max(p, q)], [yb, yb + 0.13], [-0.48, 0.12], plain(trim))
          }
        }
      }
      if (form === 'bell') {
        const [rise, parts] = [up * 0.75 + 1.7, bag.shows(0.5) ? 9 : 5]
        const half = (t: number) => (wide / 2) * (t < 0.45 ? 1 - 0.52 * Math.sin((t / 0.45) * 1.571) : t < 0.86 ? 0.48 - 0.12 * Math.sin(((t - 0.45) / 0.41) * 3.14) : 0.48 * Math.cos(((t - 0.86) / 0.14) * 1.3))
        for (let i = 0; i < parts; i++) {
          const [t, u] = [i / parts, (i + 1) / parts]
          const [p, q] = [half(t), half(u)]
          const [ya, yb] = [H - (i ? 0 : 0.3) + rise * t, H + rise * u]
          walls(() => {
            bag.quad([-p, ya, 0.03], [p, ya, 0.03], [q, yb, 0.03], [-q, yb, 0.03], bare, [[-p, ya], [p, ya], [q, yb], [-q, yb]])
            bag.quad([p, ya, -0.35], [-p, ya, -0.35], [-q, yb, -0.35], [q, yb, -0.35], bare)
          })
          bag.quad([p, ya, 0.14], [p, ya, -0.42], [q, yb, -0.42], [q, yb, 0.14], plain(trim))
          bag.quad([-q, yb, 0.14], [-q, yb, -0.42], [-p, ya, -0.42], [-p, ya, 0.14], plain(trim))
        }
        top = H + rise
      }
      if (form === 'hoist') bag.box([-0.14, 0.14], [H + up - 1.15, H + up - 0.9], [0, 1.1], IRON, '')
      if (up > 1.5) {
        const hoist = form === 'hoist'
        opening(bag, sides.front, wide / 2, H + up * (form === 'bell' ? 0.12 : 0.14), hoist ? 1.1 : 0.9, hoist ? 1.7 : 1.2, form === 'bell' ? OPENING.round : hoist ? OPENING.shutter : OPENING.small, hoist ? door : trim, 0.09)
      }
      if (chimneys) chimney(bag, 0, -deep + 1.3, H + up * 0.7, H + up + 1.1, ink(K.brick, '#a06a5e'), 2)
      return top
    }
    case 'hip': {
      const [up, low] = [(deep / 2) * pitch, H - over * pitch]
      const inset = Math.min(wide / 2 - 0.3, deep / 2)
      const [a, b, c, e]: Point[] = [[x0 - over, low, over], [x1 + over, low, over], [x1 + over, low, -deep - over], [x0 - over, low, -deep - over]]
      const [m, n]: Point[] = [[x0 + inset, H + up, -deep / 2], [x1 - inset, H + up, -deep / 2]]
      slope(bag, a, b, n, m, roof, edge)
      slope(bag, c, e, m, n, roof, edge)
      slope(bag, b, c, n, n, roof, edge)
      slope(bag, e, a, m, m, roof, edge)
      if (chimneys) {
        chimney(bag, x0 + inset, -deep / 2 - 0.6, H + up * 0.7, H + up + 1.2, ink(K.brick, '#a97468'))
        if (wide > 8) chimney(bag, x1 - inset, -deep / 2 - 0.6, H + up * 0.7, H + up + 1.2, ink(K.brick, '#a97468'))
      }
      return H + up
    }
    case 'mansard': {
      const [steep, inset, cap] = [2.5, 0.85, 1]
      const ring = (y: number, out: number): Point[] => [[x0 - (left ? 0 : out), y, out], [x1 + (right ? 0 : out), y, out], [x1 + (right ? 0 : out), y, -deep - out], [x0 - (left ? 0 : out), y, -deep - out]]
      const [low, high] = [ring(H - 0.05, 0.3), ring(H + steep, -inset)]
      const top = H + steep + cap
      for (let i = 0; i < 4; i++) bag.quad(low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], roof)
      for (const side of [sides.front, sides.back]) slab(bag, side, -0.3, wide + 0.3, H - 0.35, H + 0.05, 0, 0.42, edge)
      const middle = (high[0][2] + high[2][2]) / 2
      const [a, b]: Point[] = [[high[0][0], top, middle], [high[1][0], top, middle]]
      bag.quad(high[0], high[1], b, a, tint(roof, 1.1))
      bag.quad(high[2], high[3], a, b, tint(roof, 1.1))
      bag.triangle(high[1], high[2], b, roof)
      bag.triangle(high[3], high[0], a, roof)
      if (chimneys) chimney(bag, x1 - 0.5, -deep / 2, H + 1, top + 1.3, ink(K.brick, '#9a6258'), 3, false)
      for (let i = 0; i < dormers; i++) dormer(bag, ((i + 0.5) * wide) / dormers + x0, H + 0.45, -0.1, trim, roof, bare, 1)
      return top
    }
    case 'flat': {
      walls(() => { for (const side of Object.values(sides)) slab(bag, side, -0.05, side.long + 0.05, H - 0.1, H + 0.75, -0.3, 0.1, bare) })
      bag.quad([x0, H + 0.12, 0], [x1, H + 0.12, 0], [x1, H + 0.12, -deep], [x0, H + 0.12, -deep], ink(K.paving, '#a8939c'))
      return H + 0.75
    }
  }
}
