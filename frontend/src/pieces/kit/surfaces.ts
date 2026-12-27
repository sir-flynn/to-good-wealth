import { BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, Vector2, Vector3 } from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = readonly [number, number]
/** x, y, z, radius */
export type Knot = readonly [number, number, number, number]
/** z, half width, floor, roof, squareness (2 is an ellipse, higher is boxier) */
export type Section = readonly [number, number, number, number, number]
/** z, half beam, keel, deck */
export type Frame = readonly [number, number, number, number]

const CREASE = 0.7
/** Limbs have few sides, so they need a wider angle to stay round. */
const LIMB_CREASE = 1.1

function catmull(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

/** Smoothly resamples rows of numbers, always keeping the first and last. */
function resample(rows: readonly (readonly number[])[], count: number): number[][] {
  const last = rows.length - 1
  return Array.from({ length: count + 1 }, (_, i) => {
    const at = (i / count) * last
    const k = Math.min(last - 1, Math.floor(at))
    const [p, q, r, s] = [rows[Math.max(0, k - 1)], rows[k], rows[k + 1], rows[Math.min(last, k + 2)]]
    return q.map((v, n) => catmull(p[n], v, r[n], s[n], at - k))
  })
}

/** Skins a grid of rings, each `around + 1` points, and closes both ends. */
function skin(rings: Vector3[][], crease = CREASE): BufferGeometry {
  const stride = rings[0].length
  const points = rings.flat()
  const index: number[] = []
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < stride - 1; j++) {
      const a = i * stride + j
      index.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  }
  for (const end of [0, rings.length - 1]) {
    const ring = rings[end]
    const centre = ring.slice(1).reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(stride - 1)
    const c = points.push(centre) - 1
    for (let j = 0; j < stride - 1; j++) {
      const a = end * stride + j
      if (end) index.push(a, c, a + 1)
      else index.push(a, a + 1, c)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points.flatMap((p) => [p.x, p.y, p.z]), 3))
  geometry.setIndex(index)
  return toCreasedNormals(geometry, crease)
}

const power = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e

/** A body lofted along z through rounded cross sections. */
export function loft(sections: readonly Section[], rings: number, around: number): BufferGeometry {
  return skin(resample(sections, rings).map(([z, w, floor, roof, n]) =>
    Array.from({ length: around + 1 }, (_, j) => {
      const a = (-j / around) * Math.PI * 2
      const e = 2 / n
      return new Vector3(w * power(Math.cos(a), e), (floor + roof) / 2 + ((roof - floor) / 2) * power(Math.sin(a), e), z)
    })))
}

/** A boat hull: rounded below, flat across the deck. */
export function hull(frames: readonly Frame[], rings: number, around: number): BufferGeometry {
  return skin(resample(frames, rings).map(([z, beam, keel, deck]) => {
    const under = Array.from({ length: around + 1 }, (_, j) => {
      const a = (j / around) * Math.PI
      return new Vector3(beam * power(Math.cos(a), 0.7), deck - (deck - keel) * power(Math.sin(a), 0.8), z)
    })
    return [...under, under[0].clone()]
  }))
}

/** A tapering limb through knots; ends are rounded off by their own radii. */
export function limb(knots: readonly Knot[], rings: number, around: number): BufferGeometry {
  const path = resample(knots, rings)
  const curve = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x, y, z)))
  const frames = curve.computeFrenetFrames(rings)
  return skin(path.map(([x, y, z, r], i) =>
    Array.from({ length: around + 1 }, (_, j) => {
      const a = (-j / around) * Math.PI * 2
      return new Vector3(x, y, z)
        .addScaledVector(frames.normals[i], Math.cos(a) * r)
        .addScaledVector(frames.binormals[i], Math.sin(a) * r)
    })), LIMB_CREASE)
}

/** Drops the zero-area slivers a lathe leaves where a profile meets its axis. */
function withoutSlivers(source: BufferGeometry): BufferGeometry {
  const { array } = source.getAttribute('position')
  const kept: number[] = []
  for (let i = 0; i < array.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((n) => new Vector3().fromArray(array, i + n))
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-9) kept.push(...array.slice(i, i + 9))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(kept, 3))
  return geometry
}

/** Turned on a lathe about y, from [radius, height] pairs running bottom to top. */
export function turned(profile: readonly Point[], around: number, from = 0, sweep = Math.PI * 2): BufferGeometry {
  const lathe = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), around, from, sweep)
  return toCreasedNormals(withoutSlivers(lathe.toNonIndexed()), CREASE)
}

/** A hat brim: turned, then curled up at the sides and dipped front and back by `curl` at its edge. */
export function brim(profile: readonly Point[], around: number, curl: number): BufferGeometry {
  const radii = profile.map(([r]) => r)
  const [inner, outer] = [Math.min(...radii), Math.max(...radii)]
  return skin(profile.map(([r, y]) => Array.from({ length: around + 1 }, (_, j) => {
    const a = (j / around) * Math.PI * 2
    return new Vector3(r * Math.cos(a), y + curl * ((r - inner) / (outer - inner)) ** 2 * Math.cos(2 * a), r * Math.sin(a))
  })))
}

export type Corner = readonly [number, number, number]

/** A sail set between its tack, head and clew. It fills sideways by `belly`, and its free edge curves out by `roach`. */
export function sail([tack, head, clew]: readonly [Corner, Corner, Corner], belly: number, roach: number, rows: number): BufferGeometry {
  const foot = new Vector3(...clew).sub(new Vector3(...tack)).normalize()
  const points: Vector3[] = []
  const front: number[] = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= rows - i; j++) {
      const [up, out] = [i / rows, j / rows]
      const point = new Vector3()
        .addScaledVector(new Vector3(...tack), 1 - up - out)
        .addScaledVector(new Vector3(...head), up)
        .addScaledVector(new Vector3(...clew), out)
        .addScaledVector(foot, 4 * roach * up * out)
      point.x += 4 * belly * out * (1 - out) * (1 - up)
      const k = points.push(point) - 1
      if (j === rows - i) continue
      const above = k + rows - i + 1
      front.push(k, above, k + 1)
      if (j < rows - i - 1) front.push(k + 1, above, above + 1)
    }
  }
  const face = (index: number[]) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(points.flatMap((p) => [p.x, p.y, p.z]), 3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    return geometry.toNonIndexed()
  }
  return mergeGeometries([face(front), face([...front].reverse())])
}

/** Resamples a loose outline into a smooth closed one. */
export function flowing(outline: readonly Point[], count: number): Point[] {
  const closed = new CatmullRomCurve3(outline.map(([a, b]) => new Vector3(a, b, 0)), true)
  return closed.getPoints(count).slice(0, -1).map((p) => [p.x, p.y])
}

/** A bevelled slab with its outline in xy, centred on z. */
export function slab(outline: readonly Point[], thickness: number, bevel: number, bevelSegments: number): BufferGeometry {
  const depth = Math.max(0.01, thickness - bevel * 2)
  const geometry = new ExtrudeGeometry(new Shape(outline.map(([a, b]) => new Vector2(a, b))), {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments,
  })
  geometry.deleteAttribute('uv')
  return toCreasedNormals(geometry.translate(0, 0, -depth / 2), CREASE)
}

/** Flat triangles given corner by corner, each with a reverse face. */
export function folded(triangles: readonly (readonly (readonly [number, number, number])[])[]): BufferGeometry {
  const corners = triangles.flatMap(([a, b, c]) => [a, b, c, a, c, b])
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3))
  geometry.computeVertexNormals()
  return geometry
}
