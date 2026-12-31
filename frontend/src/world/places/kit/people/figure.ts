import { type BufferGeometry, CapsuleGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { fromGeometry, type Shape } from '../shape'

export type Pose = 'stand' | 'walk' | 'glass'
type Joint = [x: number, y: number, z: number]
type Arm = [shoulder: Joint, elbow: Joint, hand: Joint]

const UP = new Vector3(0, 1, 0)
const ARMS: Record<Pose, Arm[]> = {
  stand: [[[-0.21, 1.42, 0], [-0.26, 1.14, 0], [-0.22, 0.88, 0.07]], [[0.21, 1.42, 0], [0.26, 1.14, 0], [0.22, 0.88, 0.07]]],
  walk: [[[-0.21, 1.42, 0], [-0.25, 1.15, -0.11], [-0.23, 0.92, -0.06]], [[0.21, 1.42, 0], [0.25, 1.15, 0.09], [0.21, 0.94, 0.24]]],
  glass: [[[-0.21, 1.42, 0], [-0.27, 1.14, 0.02], [-0.12, 1.2, 0.24]], [[0.21, 1.42, 0], [0.25, 1.14, -0.03], [0.2, 0.9, 0.05]]],
}

function bone(a: Joint, b: Joint, from: number, to: number) {
  const way = new Vector3(...b).sub(new Vector3(...a))
  const long = way.length()
  return new CylinderGeometry(to, from, long, 6).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate(...a)
}

function shaded(shape: BufferGeometry, colour: Joint) {
  shape.setAttribute('color', new Float32BufferAttribute(Array.from({ length: shape.attributes.position.count }, () => colour).flat(), 3))
  return shape
}

/** The coat, legs and head of one pose, 1.76 m tall and facing the south. */
export function figure(pose: Pose): Record<'coats' | 'legs' | 'heads', Shape> {
  const arms = ARMS[pose]
  const chest = new CapsuleGeometry(0.155, 0.34, 3, 9).scale(1.22, 1, 0.76).translate(0, 1.2, 0)
  const hem = new CylinderGeometry(0.17, 0.21, 0.28, 9).scale(1, 1, 0.74).translate(0, 0.9, 0)
  const coat = mergeGeometries([chest, hem, ...arms.flatMap(([shoulder, elbow, hand]) => [bone(shoulder, elbow, 0.056, 0.048), bone(elbow, hand, 0.048, 0.036)])])
  const stride = pose === 'walk' ? 0.24 : 0.02
  const legs = mergeGeometries([[-0.085, stride], [0.085, -stride]].flatMap(([x, z], i) => {
    const lifted = pose === 'walk' && i ? 0.08 : 0
    const knee: Joint = [x, 0.46, z * 0.62 + 0.03]
    return [
      bone([x, 0.86, 0], knee, 0.085, 0.062), bone(knee, [x, 0.05, z - lifted], 0.062, 0.045),
      new SphereGeometry(0.07, 6, 4).scale(0.75, 0.6, 1.75).translate(x, 0.045, z + 0.05 - lifted),
    ]
  }))
  const face = shaded(new SphereGeometry(0.108, 10, 8).scale(0.88, 1.15, 0.98).translate(0, 1.635, 0.012), [1, 1, 1])
  const hair = shaded(new SphereGeometry(0.116, 10, 7, 0, 6.2832, 0, 1.75).rotateX(-0.42).scale(0.92, 1.1, 1).translate(0, 1.655, -0.008), [0.2, 0.15, 0.12])
  const neck = shaded(new CylinderGeometry(0.05, 0.055, 0.14, 6).translate(0, 1.5, 0), [0.9, 0.9, 0.9])
  const hands = arms.map(([, , hand]) => shaded(new SphereGeometry(0.043, 6, 5).translate(...hand), [1, 1, 1]))
  return {
    coats: fromGeometry(coat, ['position', 'normal']), legs: fromGeometry(legs, ['position', 'normal']),
    heads: fromGeometry(mergeGeometries([face, hair, neck, ...hands]), ['position', 'normal', 'color']),
  }
}
