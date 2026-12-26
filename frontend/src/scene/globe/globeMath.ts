import { Matrix4, Quaternion, Vector3 } from 'three'

const RAD = Math.PI / 180
const NORTH = new Vector3(0, 1, 0)

/** Unit vector for a place, matching an equirectangular map on a three.js sphere. */
export function placeVector(lat: number, lng: number): Vector3 {
  const a = lat * RAD
  const o = lng * RAD
  return new Vector3(Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o))
}

/** The turn that brings a place round to face along `view` with north kept upwards. */
export function facing(lat: number, lng: number, view: Vector3): Quaternion {
  const basis = (forward: Vector3) => {
    const right = new Vector3().crossVectors(NORTH, forward).normalize()
    return new Matrix4().makeBasis(right, new Vector3().crossVectors(forward, right), forward)
  }
  const from = basis(placeVector(lat, lng))
  return new Quaternion().setFromRotationMatrix(basis(view.clone().normalize()).multiply(from.transpose()))
}

/** A pin on a unit globe; `count` is how many places it stands for. */
export interface Pin { root: Vector3; count: number }

const APART = 0.07

/** One pin for each part of the world with places in it, so a busy city reads as one clear mark rather than a swarm. */
export function gatherPins(places: { lat: number; lng: number }[]): Pin[] {
  const pins: Pin[] = []
  for (const { lat, lng } of places) {
    const root = placeVector(lat, lng)
    const near = pins.find(pin => pin.root.distanceTo(root) < APART)
    if (near) near.count += 1
    else pins.push({ root, count: 1 })
  }
  return pins
}
