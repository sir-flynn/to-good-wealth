import { BufferAttribute, BufferGeometry, Path, Quaternion, Shape, ShapeGeometry, SphereGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { painted } from '../painted'
import { DIE_SIZE, FACES } from './dicePose'

const BODY = '#f1e6ec'
const PIP = '#2e1a47'
const CORNER = DIE_SIZE * 0.14
const FLAT = DIE_SIZE - 2 * CORNER
const PIP_RADIUS = DIE_SIZE * 0.088
const PIP_SIDES = 16
const SPACING = DIE_SIZE * 0.25
/** Half the angle of the shallow bowl drilled for each pip. */
const BOWL = 1.05

export const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
  5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]],
  6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
}
const Z = new Vector3(0, 0, 1)

/** The rounded edges and corners alone: every triangle but the two in the middle of each side. */
function edges(): BufferGeometry {
  const box = new RoundedBoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE, 3, CORNER)
  const position = box.attributes.position.array
  const normal = box.attributes.normal.array
  const kept: { position: number[]; normal: number[] } = { position: [], normal: [] }
  for (let i = 0; i < position.length; i += 9) {
    const isFlat = [0, 1, 2].some(axis => [0, 3, 6].every(v => Math.abs(normal[i + v + axis]) > 0.9999))
    if (isFlat) continue
    kept.position.push(...position.slice(i, i + 9))
    kept.normal.push(...normal.slice(i, i + 9))
  }
  box.dispose()
  const rounded = new BufferGeometry()
  rounded.setAttribute('position', new BufferAttribute(new Float32Array(kept.position), 3))
  rounded.setAttribute('normal', new BufferAttribute(new Float32Array(kept.normal), 3))
  return rounded
}

/** One flat side, facing +z, with a hole for each pip. */
function side(value: number): BufferGeometry {
  const h = FLAT / 2
  const outline = new Shape().moveTo(-h, -h).lineTo(h, -h).lineTo(h, h).lineTo(-h, h).closePath()
  outline.holes.push(...PIPS[value].map(([x, y]) => new Path().absarc(x * SPACING, y * SPACING, PIP_RADIUS, 0, Math.PI * 2, true)))
  const flat = new ShapeGeometry(outline, PIP_SIDES / 2)
  const loose = flat.toNonIndexed()
  loose.deleteAttribute('uv')
  flat.dispose()
  return loose
}

/** The inside of the shallow bowl under one pip, its rim level with z = 0. */
function bowl(): BufferGeometry {
  const radius = PIP_RADIUS / Math.sin(BOWL)
  const dish = new SphereGeometry(radius, PIP_SIDES, 2, 0, Math.PI * 2, 0, BOWL)
  const inside = dish.toNonIndexed()
  dish.dispose()
  inside.deleteAttribute('uv')
  // turned over so the open side faces +z, then lit from within
  inside.rotateX(-Math.PI / 2).translate(0, 0, radius * Math.cos(BOWL))
  const { position, normal } = inside.attributes
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i))
  for (let i = 0; i < position.count; i += 3) {
    const [x, y, z] = [position.getX(i + 1), position.getY(i + 1), position.getZ(i + 1)]
    position.setXYZ(i + 1, position.getX(i + 2), position.getY(i + 2), position.getZ(i + 2))
    position.setXYZ(i + 2, x, y, z)
    const [nx, ny, nz] = [normal.getX(i + 1), normal.getY(i + 1), normal.getZ(i + 1)]
    normal.setXYZ(i + 1, normal.getX(i + 2), normal.getY(i + 2), normal.getZ(i + 2))
    normal.setXYZ(i + 2, nx, ny, nz)
  }
  return inside
}

/** A soft-cornered plaster die with drilled, inked pips, all one geometry so each die is one draw. */
export function buildDie(): BufferGeometry {
  const dish = bowl()
  const sides = FACES.flatMap(({ value, normal }) => {
    const turn = new Quaternion().setFromUnitVectors(Z, normal)
    const seat = normal.clone().multiplyScalar(DIE_SIZE / 2)
    const place = (part: BufferGeometry) => part.applyQuaternion(turn).translate(seat.x, seat.y, seat.z)
    return [
      place(painted(side(value), BODY)),
      ...PIPS[value].map(([x, y]) => place(painted(dish.clone(), PIP).translate(x * SPACING, y * SPACING, 0))),
    ]
  })
  const parts = [painted(edges(), BODY), ...sides]
  const die = mergeGeometries(parts)
  for (const part of [dish, ...parts]) part.dispose()
  return die
}
