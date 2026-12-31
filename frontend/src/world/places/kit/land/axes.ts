type Pair = [number, number]
/** The building's own axes, u and v, against the map's: x to the east and z to the south. Metres. */
export interface Axes {
  toMap(u: number, v: number): Pair
  toBuilding(x: number, z: number): Pair
}

export function turnedBy(angle: number): Axes {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return { toMap: (u, v) => [u * c + v * s, -u * s + v * c], toBuilding: (x, z) => [x * c - z * s, x * s + z * c] }
}
