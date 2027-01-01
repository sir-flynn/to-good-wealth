import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from 'three'
import { useEffect, useMemo } from 'react'
import type { SculptureId } from './load/loadDream'
import { edgeAt, reachAt, seedOf } from './shore/shoreline'
import { halfBeam, HULL, LENGTH } from './yachtHull'

type Spot = [x: number, z: number]

const material = new MeshStandardMaterial({ color: '#ffb469', emissive: '#ffb469', emissiveIntensity: 2.4 })

/** Clear of the water however she rides it. */
const AFLOAT = 0.05

/** A flat line on the water round a closed outline, so far outside it and so wide. */
function lineRound(outline: Spot[], clear: number, width: number, height: number): BufferGeometry {
  const count = outline.length
  const positions: number[] = []
  const indices: number[] = []
  outline.forEach(([x, z], i) => {
    const [ax, az] = outline[(i + count - 1) % count]
    const [bx, bz] = outline[(i + 1) % count]
    const length = Math.hypot(bx - ax, bz - az)
    const [nx, nz] = [-(bz - az) / length, (bx - ax) / length]
    for (const reach of [clear, clear + width]) positions.push(x + nx * reach, height, z + nz * reach)
    const [a, b] = [i * 2, ((i + 1) % count) * 2]
    indices.push(a, a + 1, b, b, a + 1, b + 1)
  })
  const line = new BufferGeometry()
  line.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  line.setIndex(indices)
  line.computeVertexNormals()
  return line
}

const TURNS = 120
/** Turns to each side over which the line is evened out, so that it follows the island without its every bay. */
const EVEN = 7

/** A line of lamplight on the water round a dream's island, matching the active space on the board. */
export function HighlightRing({ sculpture }: { sculpture: SculptureId }) {
  const geometry = useMemo(() => {
    const seed = seedOf(sculpture)
    const turns = Array.from({ length: TURNS }, (_, i) => (i / TURNS) * Math.PI * 2)
    const far = turns.map(turn => edgeAt(turn).from + reachAt(turn, seed))
    return lineRound(turns.map((turn, i): Spot => {
      let out = 0
      for (let k = -EVEN; k <= EVEN; k++) out += far[(i + k + TURNS) % TURNS] / (2 * EVEN + 1)
      return [Math.sin(turn) * out, Math.cos(turn) * out]
    }), 0.12, 0.025, 0.02)
  }, [sculpture])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} />
}

/** How far the line round Aqualot stands off from her hull and how wide it is, in metres of the real yacht. */
const CLEAR = 2.4
const WIDTH = 0.6

function buildHullRing(): BufferGeometry {
  const steps = 40
  const k = HULL / LENGTH
  /** Her tender lies alongside aft, on the side towards the board, and the line swells out round both. */
  const beside = (along: number) => 5.6 * Math.max(0, 1 - ((along - 9.5) / 17) ** 4)
  /** Round at her quarters. */
  const quarter = (along: number) => (1 - Math.max(0, 1 - along / 7) ** 2.6) ** (1 / 2.6)
  const at = (along: number, side: number): Spot => [(along - LENGTH / 2) * k, side * (halfBeam(along) + (side < 0 ? beside(along) : 0)) * quarter(along) * k]
  // out along one side from the middle of the stern to the bow, and back along the other
  const along = Array.from({ length: steps }, (_, i) => LENGTH * ((i + 1) / steps) ** 1.6) // closer together where it bends
  const outline: Spot[] = [[(-LENGTH / 2) * k, 0], ...along.map(x => at(x, 1)), ...along.slice(0, -1).reverse().map(x => at(x, -1))]
  return lineRound(outline, CLEAR * k, WIDTH * k, AFLOAT)
}

const hullRing = buildHullRing()

/** The same line on the water round Aqualot. */
export function HullRing() {
  return <mesh geometry={hullRing} material={material} dispose={null} />
}
