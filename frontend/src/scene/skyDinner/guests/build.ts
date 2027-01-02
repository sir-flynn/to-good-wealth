import { BufferAttribute, Matrix4, Mesh, Vector3, Vector4 } from 'three'
import { Sculptor } from '../../../models/sculpt/Sculptor'
import { type Sway, solidMaterial, swayingDepth } from '../light/solid'
import type { DinnerLevel } from '../levels'
import { SEATS } from '../seats'
import { figure } from './figure'
import { PEOPLE } from './people'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** All nine guests in one shape, so that they cost one drawing and not thirty. Each point says whose it is and what it moves with. */
export function* buildGuests(level: DinnerLevel): Generator<void, { mesh: Mesh; sway: Sway }> {
  const all = new Sculptor()
  const joint: number[] = []
  const sway: Sway = {
    uSway: { value: PEOPLE.map(({ look: [turn, nod] }) => new Vector4(0, 0, turn, nod)) },
    uNeck: { value: [] }, uFacing: { value: [] }, uElbow: { value: [] },
  }
  const at = new Vector3()
  for (const [who, guest] of PEOPLE.entries()) {
    const { x, z, turn } = SEATS[guest.seat]
    const { body, head, joints: { neck, elbow } } = yield* figure(guest, level)
    for (const [part, isHead] of [[body, false], [head, true]] as const) {
      const { points } = part.soFar
      for (let i = 0; i < points.length; i += 3) {
        at.fromArray(points, i)
        // hands that lie on the cloth stay there, however the body leans
        const loose = isHead ? 1 : clamp((0.34 - (at.z - guest.lean * 0.6)) / 0.22)
        const arm = guest.toast && !isHead && at.x < elbow[0] + 0.09 && at.z > elbow[2] - 0.02 ? clamp((at.z - elbow[2] + 0.02) / 0.06) * clamp((elbow[0] + 0.09 - at.x) / 0.04) : 0
        joint.push(who, loose, isHead ? clamp((at.y - neck[1] + 0.05) / 0.07) : 0, arm)
      }
      all.append(part, new Matrix4().makeRotationY(turn).setPosition(x, 0, z))
      yield
    }
    const place = new Matrix4().makeRotationY(turn).setPosition(x, 0, z)
    sway.uNeck.value.push(new Vector3(...neck).applyMatrix4(place))
    sway.uElbow.value.push(new Vector3(...elbow).applyMatrix4(place))
    sway.uFacing.value.push(new Vector3(Math.sin(turn), Math.cos(turn), 0))
  }
  const shape = all.build()
  shape.setAttribute('joint', new BufferAttribute(new Float32Array(joint), 4))
  const mesh = new Mesh(shape, solidMaterial(sway))
  mesh.customDepthMaterial = swayingDepth(sway)
  mesh.frustumCulled = false
  return { mesh, sway }
}
