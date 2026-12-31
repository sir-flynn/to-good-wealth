// Stone causeways: paved decks with kerbs on low arches, one continuous build from the board's paving to a gate.
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, AdditiveBlending, PlaneGeometry, Shape, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box } from '@game/models/sculpt/box'
import { limb } from '@game/models/sculpt/organic'
import * as P from '@game/models/sculpt/palette'
import { seeded } from '@game/models/sculpt/random'
import { Sculptor } from '@game/models/sculpt/Sculptor'
import { bend } from './line'
import { fromSculptor } from './model'
import { DECK, WIDTH } from './plan'

const STONE_SCALE = 0.28
const SLAB = 0.5
const JOINT = 0.014
const KERB = { width: 0.06, rise: 0.026 }
const THICK = 0.075
const LAMP_EVERY = 2.4
const FROM_LAMP_TO_EDGE = 0.045

/** Stone that is waiting to be welded, kept by finish. */
export class Yard {
  parts = new Map()
  random = seeded(41)

  /** Gives stone its own piece of the texture and a tone, then keeps it. Call before bending so that the grain follows the line. */
  dress(geometry) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    const { position, normal, uv } = flat.attributes
    const tone = 0.93 + this.random() * 0.14
    const [u0, v0] = [this.random(), this.random()]
    for (let i = 0; i < position.count; i++) {
      const top = Math.abs(normal.getY(i)) > 0.5
      const side = Math.abs(normal.getX(i)) > 0.5
      uv.setXY(i, (!top && side ? position.getZ(i) : position.getX(i)) * STONE_SCALE + u0, (top ? position.getZ(i) : position.getY(i)) * STONE_SCALE + v0)
    }
    flat.setAttribute('color', new BufferAttribute(new Float32Array(position.count * 3).fill(tone), 3))
    for (const name of Object.keys(flat.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) flat.deleteAttribute(name)
    return flat
  }

  keep(finish, geometry) { this.parts.set(finish, [...(this.parts.get(finish) ?? []), geometry]) }

  /** A block by its extents, its top at y[1]. */
  block(finish, [x0, x1], [y0, y1], [z0, z1], round = 0.01) {
    const made = round ? new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 1, round) : new BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    made.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    this.keep(finish, this.dress(made))
  }

  /** A flat shape in plan, given clockwise or not as [x, z] points. */
  plate(finish, points, [y0, y1]) {
    const made = new ExtrudeGeometry(new Shape().setFromPoints(points.map(([x, z]) => ({ x, y: -z }))), { depth: y1 - y0, bevelEnabled: false })
    made.rotateX(-Math.PI / 2).translate(0, y0, 0)
    this.keep(finish, this.dress(made))
  }

  build(stone) {
    const group = new Group()
    for (const [finish, parts] of this.parts) {
      const geometry = mergeGeometries(parts)
      parts.forEach(part => part.dispose())
      const made = new Mesh(geometry, finish === 'bronze' ? stone.bronze : stone.paving[finish])
      made.castShadow = made.receiveShadow = true
      group.add(made)
    }
    return group
  }
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A wall seen from both sides, whose underside rises and falls: short upright strips, so that it bends cleanly. */
function arcade(from, to, half, top, under) {
  const steps = Math.ceil((to - from) / 0.04)
  const position = []
  const normal = []
  const quad = (points, n) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...points[k])
      normal.push(...n)
    }
  }
  for (let i = 0; i < steps; i++) {
    const [a, b] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps]
    const [ya, yb] = [under(a), under(b)]
    quad([[half, ya, a], [half, top, a], [half, top, b], [half, yb, b]], [1, 0, 0])
    quad([[-half, yb, b], [-half, top, b], [-half, top, a], [-half, ya, a]], [-1, 0, 0])
    const steep = Math.hypot(b - a, yb - ya)
    quad([[-half, ya, a], [half, ya, a], [half, yb, b], [-half, yb, b]], [0, -(b - a) / steep, (yb - ya) / steep])
  }
  quad([[-half, top, from], [half, top, from], [half, -0.3, from], [-half, -0.3, from]], [0, 0, -1])
  quad([[-half, -0.3, to], [half, -0.3, to], [half, top, to], [-half, top, to]], [0, 0, 1])
  const made = new BufferGeometry()
  made.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  made.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  made.setAttribute('uv', new BufferAttribute(new Float32Array((position.length / 3) * 2), 2))
  return made
}

let pool
/** The soft round pool of light under a lamp. */
function poolOfLight() {
  if (pool) return pool
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 })
  const pen = canvas.getContext('2d')
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, light] of [[0, 1], [0.2, 0.62], [0.5, 0.2], [0.8, 0.04], [1, 0]]) fade.addColorStop(at, `rgb(${255 * light},${166 * light},${88 * light})`)
  pen.fillStyle = fade
  pen.fillRect(0, 0, 128, 128)
  pool = new MeshBasicMaterial({ map: new CanvasTexture(canvas), color: '#ffffff', transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 })
  return pool
}

/**
 * Lays one causeway into the yard.
 * `from` and `to`: where the stone begins and ends along the line. `flare`: how much wider the board end opens. `end`: the height
 * of the paving where it comes ashore. `open`: stretches [from, to, side] where the kerb is left out because something joins there.
 * `ashore`: length at the far end that lies on land, with no arches.
 */
export function layCauseway(yard, fittings, pools, line, { from = -0.19, to = line.length, flare = 1.5, end = DECK, ashore = 0, open = [], lamps = true, farFlare = 1 }) {
  const water = line.length
  const spread = (s) => 1 + (flare - 1) * (1 - smooth(from + 0.25, 1.35, s)) + (farFlare - 1) * smooth(water - 1.1, water - 0.15, s)
  const lift = (s) => (end - DECK) * smooth(water - 1.7, water - 0.1, s)
  const shape = { spread, lift }
  const lay = (finish, geometry) => yard.keep(finish, bend(yard.dress(geometry), line, shape))
  const run = to - from
  const half = WIDTH / 2

  // paving: pairs of slabs either side of a bronze line
  const rows = Math.round(run / SLAB)
  const step = run / rows
  for (let i = 0; i < rows; i++) {
    const s = from + (i + 0.5) * step
    for (const side of [-1, 1]) {
      const wide = half - KERB.width - 0.012 - JOINT
      const slab = new RoundedBoxGeometry(wide, THICK, step - JOINT, 1, 0.008)
      lay('light', slab.translate(side * (0.012 + JOINT / 2 + wide / 2), DECK - THICK / 2, s))
    }
  }
  const fine = Math.round(run / 0.12)
  lay('bronze', new BoxGeometry(0.02, 0.02, run, 1, 1, fine).translate(0, DECK - 0.007, from + run / 2))

  // kerbs, in lengths as long as two slabs, left out where something joins
  const isOpen = (a, b, side) => open.some(([p, q, which]) => which === side && a < q - 0.01 && b > p + 0.01)
  for (const side of [-1, 1]) {
    const cuts = [from, to, ...open.filter(([, , which]) => which === side).flatMap(([a, b]) => [a, b])].sort((a, b) => a - b)
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 0.05 || isOpen(cuts[k - 1], cuts[k], side)) continue
      const count = Math.max(1, Math.round((cuts[k] - cuts[k - 1]) / (2 * step)))
      const long = (cuts[k] - cuts[k - 1]) / count
      for (let i = 0; i < count; i++) {
        const coping = new BoxGeometry(KERB.width, THICK + KERB.rise, long - 0.008, 1, 1, 6)
        lay('light', coping.translate(side * (half - KERB.width / 2), DECK + KERB.rise - (THICK + KERB.rise) / 2, cuts[k - 1] + (i + 0.5) * long))
      }
    }
  }

  // the body: one wall pierced by low arches, its piers standing a little proud
  const [first, last] = [0.75, water - Math.max(0.35, ashore)]
  const arches = Math.max(1, Math.round((last - first) / 1.2))
  const pitch = (last - first) / arches
  const pier = 0.24
  const top = DECK - THICK + 0.004
  lay('honed', arcade(from, to, WIDTH / 2 - 0.035, top, (s) => {
    if (s <= first || s >= last) return -0.3
    const within = (((s - first) % pitch) - pier / 2) / (pitch - pier)
    return within <= 0 || within >= 1 ? -0.3 : -0.035 + Math.sqrt(1 - (2 * within - 1) ** 2) * 0.125
  }))
  for (let i = 0; i <= arches; i++) {
    const s = first + i * pitch
    lay('honed', new RoundedBoxGeometry(WIDTH + 0.05, 0.36, pier - 0.03, 1, 0.012).translate(0, 0.055 - 0.18, s))
    lay('base', new RoundedBoxGeometry(WIDTH + 0.09, 0.3, pier + 0.02, 1, 0.012).translate(0, 0.012 - 0.15, s))
  }

  // lamps stand on the piers, first one side and then the other
  if (lamps) {
    const count = Math.max(1, Math.round((last - first) / LAMP_EVERY))
    // the last pier is left to whatever stands there: a gate or a landing
    for (let i = 0; i < count; i++) {
      const s = first + Math.round((i * arches) / count) * pitch
      const side = i % 2 ? 1 : -1
      if (isOpen(s - 0.1, s + 0.1, side)) continue
      const [x, z] = line.beside(s, side * (half - FROM_LAMP_TO_EDGE + 0.02) * spread(s))
      lamp(fittings, x, DECK + KERB.rise + lift(s), z)
      const light = new PlaneGeometry(1, 1.3, 8, 10).rotateX(-Math.PI / 2)
      const { position } = light.attributes
      // only as much of the round pool as falls on the paving
      const reach = 0.65
      for (let k = 0; k < position.count; k++) {
        const across = (position.getX(k)) * (WIDTH - 2 * KERB.width)
        light.attributes.uv.setXY(k, 0.5 + (across - side * half) / (2 * reach), light.attributes.uv.getY(k))
        position.setXYZ(k, across, DECK + 0.004, position.getZ(k) + s)
      }
      pools.push(bend(light, line, shape))
    }
  }
}

/** A knee-high bronze lamp. */
export function lamp(s, x, y, z, tall = 0.24) {
  const at = (h) => new Vector3(x, y + h, z)
  limb(s, at(-0.01), at(0.016), 0.034, 0.03, 10, P.bronze)
  limb(s, at(0), at(tall), 0.013, 0.011, 8, P.bronze)
  limb(s, at(tall), at(tall + 0.062), 0.026, 0.03, 10, P.bulb)
  limb(s, at(tall + 0.06), at(tall + 0.082), 0.044, 0.012, 10, P.bronze)
}

/** Two stone piers with lit caps, either side of the way in. `yaw` turns +z to face whoever arrives. */
export function gatePiers(s, x, y, z, yaw, apart, finish = P.bladeStone) {
  for (const side of [-1, 1]) {
    const matrix = new Matrix4().makeRotationY(yaw).scale(new Vector3(0.8, 0.8, 0.8)).setPosition(x + Math.cos(yaw) * side * apart, y, z - Math.sin(yaw) * side * apart)
    const put = (w, a, b, f, bevel = 0.01) => box(s, [-w, w], [a, b], [-w, w], f, { bevel, matrix })
    put(0.1, -0.4, 0.05, finish)
    put(0.078, 0.05, 0.4, finish)
    put(0.1, 0.4, 0.43, P.paleStone)
    put(0.05, 0.43, 0.52, P.bulb)
    put(0.066, 0.52, 0.54, P.bronze)
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(s, [cx * 0.052 - 0.006, cx * 0.052 + 0.006], [0.43, 0.52], [cz * 0.052 - 0.006, cz * 0.052 + 0.006], P.bronze, { matrix })
  }
}

/** All the pools of light in one draw. */
export function lightPools(parts) {
  const made = new Mesh(mergeGeometries(parts), poolOfLight())
  made.renderOrder = 2
  parts.forEach(part => part.dispose())
  return made
}

export const finishFittings = (fittings) => fromSculptor(fittings, { grain: 2 })
