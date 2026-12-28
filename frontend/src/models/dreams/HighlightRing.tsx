import { BufferAttribute, BufferGeometry, ExtrudeGeometry, MeshStandardMaterial, Path, Shape } from 'three'
import { halfBeam, HULL, LENGTH } from './yachtHull'

/** The line stands just clear of the plinth and has a height of its own, so it is as even seen from the water as from above. */
const HALF = 1.503
const LINE = 0.02
const HEIGHT = 0.009
const LIFT = 0.01
const CORNER = 0.035

function rounded<T extends Path>(outline: T, half: number, corner: number): T {
  const straight = half - corner
  outline.moveTo(half, -straight)
  for (const [x, y, turn] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) outline.absarc(x * straight, y * straight, corner, (turn * Math.PI) / 2, ((turn + 1) * Math.PI) / 2, false)
  outline.closePath()
  return outline
}

function buildRing(): BufferGeometry {
  const shape = rounded(new Shape(), HALF, CORNER)
  shape.holes.push(rounded(new Path(), HALF - LINE, CORNER - LINE))
  return new ExtrudeGeometry(shape, { depth: HEIGHT, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, LIFT, 0)
}

const geometry = buildRing()
const material = new MeshStandardMaterial({ color: '#ffb469', emissive: '#ffb469', emissiveIntensity: 2.4 })

/** A line of lamplight round the plinth, matching the active space on the board. */
export function HighlightRing() {
  return <mesh geometry={geometry} material={material} dispose={null} />
}

/** How far the line round Aqualot stands off from her hull and how wide it is, in metres of the real yacht. */
const CLEAR = 2.4
const WIDTH = 0.6
/** Clear of the water however she rides it. */
const AFLOAT = 0.05

function buildHullRing(): BufferGeometry {
  const steps = 40
  const k = HULL / LENGTH
  // out along one side from the middle of the stern to the bow, and back along the other
  const half = Array.from({ length: steps + 1 }, (_, i): [number, number] => [(LENGTH * i) / steps, halfBeam((LENGTH * i) / steps)])
  const outline = [[0, 0] as [number, number], ...half, ...half.slice(0, -1).reverse().map(([x, z]): [number, number] => [x, -z])]
  const count = outline.length
  const positions: number[] = []
  const indices: number[] = []
  outline.forEach(([x, z], i) => {
    const [ax, az] = outline[(i + count - 1) % count]
    const [bx, bz] = outline[(i + 1) % count]
    const length = Math.hypot(bx - ax, bz - az)
    const [nx, nz] = [-(bz - az) / length, (bx - ax) / length]
    for (const reach of [CLEAR, CLEAR + WIDTH]) positions.push((x + nx * reach - LENGTH / 2) * k, AFLOAT, (z + nz * reach) * k)
    const [a, b] = [i * 2, ((i + 1) % count) * 2]
    indices.push(a, a + 1, b, b, a + 1, b + 1)
  })
  const ring = new BufferGeometry()
  ring.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  ring.setIndex(indices)
  ring.computeVertexNormals()
  return ring
}

const hullRing = buildHullRing()

/** The same line on the water round Aqualot. */
export function HullRing() {
  return <mesh geometry={hullRing} material={material} dispose={null} />
}
