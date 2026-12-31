import { Matrix4, Vector3 } from 'three'
import { placeVector } from '../../scene/globe/globeMath'

/** Where a place is on the planet, and how its maps lie. */
export interface Spot {
  lat: number
  lng: number
  /** Degrees the top of its maps is turned from true north. */
  turn: number
  /** Metres above the sea of its ground floor. */
  height: number
}

const NORTH = new Vector3(0, 1, 0)
const RAD = Math.PI / 180

/** Turns the axes of the globe, in which a place lies along `placeVector`, into the place's own: x to the east of its maps, y up and z to the south. */
export function toPlace({ lat, lng, turn }: Spot): Matrix4 {
  const up = placeVector(lat, lng)
  const east = new Vector3().crossVectors(NORTH, up).normalize()
  const north = new Vector3().crossVectors(up, east)
  const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)]
  const y = north.clone().multiplyScalar(c).addScaledVector(east, -s)
  const x = east.clone().multiplyScalar(c).addScaledVector(north, s)
  return new Matrix4().set(x.x, x.y, x.z, 0, up.x, up.y, up.z, 0, -y.x, -y.y, -y.z, 0, 0, 0, 0, 1)
}
