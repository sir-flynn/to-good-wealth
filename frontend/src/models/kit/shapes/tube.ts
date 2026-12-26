import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A point the tube passes through, with its half width across and half height. */
export type Station = readonly [x: number, y: number, z: number, across: number, up?: number]

export interface TubeSkin {
  /** A point on the skin: `along` and `around` run 0 to 1, lifted clear by `lift`. Around starts at the side and goes over the top. */
  at: (along: number, around: number, lift: number) => Vector3
}

const UP = new Vector3(0, 1, 0)
const AHEAD = new Vector3(0, 0, 1)

/** A smooth limb or body through a run of stations, with an oval section that swells and narrows. `bulge` rounds its ends. */
export function tube(s: Sculptor, stations: readonly Station[], rings: number, sides: number, finish: Finish, bulge = 0.45): TubeSkin {
  const curve = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const sizes = new CatmullRomCurve3(stations.map(([, , , across, up = across]) => new Vector3(across, up, 0)))
  let side = new Vector3()
  const frames = Array.from({ length: rings + 1 }, (_, i) => {
    const t = i / rings
    const ahead = curve.getTangent(t)
    if (i === 0) side.crossVectors(Math.abs(ahead.y) > 0.8 ? AHEAD : UP, ahead)
    else side = side.clone().addScaledVector(ahead, -side.dot(ahead))
    side.normalize()
    const size = sizes.getPoint(t)
    return { centre: curve.getPoint(t), side, over: new Vector3().crossVectors(ahead, side), across: Math.max(size.x, 1e-4), up: Math.max(size.y, 1e-4) }
  })
  const point = (ring: number, around: number, lift: number) => {
    const { centre, side: x, over: y, across, up } = frames[ring]
    const a = around * Math.PI * 2
    return centre.clone().addScaledVector(x, Math.cos(a) * (across + lift)).addScaledVector(y, Math.sin(a) * (up + lift))
  }

  const positions: number[] = []
  const index: number[] = []
  for (let ring = 0; ring <= rings; ring++) {
    for (let k = 0; k < sides; k++) positions.push(...point(ring, k / sides, 0).toArray())
  }
  const id = (ring: number, k: number) => ring * sides + (k % sides)
  for (let ring = 0; ring < rings; ring++) {
    for (let k = 0; k < sides; k++) index.push(id(ring, k), id(ring, k + 1), id(ring + 1, k + 1), id(ring, k), id(ring + 1, k + 1), id(ring + 1, k))
  }
  // rounded ends, so a limb never shows a hollow
  for (const [ring, next, out] of [[0, 1, -1], [rings, rings - 1, 1]]) {
    const { centre, across, up } = frames[ring]
    const away = centre.clone().sub(frames[next].centre).normalize()
    const pole = positions.length / 3
    positions.push(...centre.clone().addScaledVector(away, Math.min(across, up) * bulge).toArray())
    for (let k = 0; k < sides; k++) index.push(pole, id(ring, out > 0 ? k : k + 1), id(ring, out > 0 ? k + 1 : k))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  s.add(geometry, finish)

  return {
    at: (along, around, lift) => {
      const place = Math.min(rings - 1e-6, Math.max(0, along * rings))
      const ring = Math.floor(place)
      return point(ring, around, lift).lerp(point(ring + 1, around, lift), place - ring)
    },
  }
}
