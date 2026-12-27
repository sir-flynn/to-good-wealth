import {
  type Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, type IUniform, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry,
  ShaderMaterial, type Vector3,
} from 'three'
import { PATCH, patchFragment, patchVertex } from './patchShader'

export interface Patch {
  kind: keyof typeof PATCH
  at: Vector3
  /** Half of the side of what it lights. */
  half: number
  life: number
  colour: Color
  turn?: number
  strength?: number
  /** Seconds until it is lit. */
  wait?: number
}

const ROOM = 24
const PARTS = ['place', 'course', 'tint'] as const

/** Light lying on the paving, all of it in one draw. */
export class Patches {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  private readonly parts = PARTS.map(() => new InstancedBufferAttribute(new Float32Array(ROOM * 4), 4))
  private next = 0

  constructor(bloom: boolean, uniforms: Record<string, IUniform>) {
    const geometry = new InstancedBufferGeometry()
    const plane = new PlaneGeometry(1, 1)
    geometry.index = plane.index
    geometry.setAttribute('position', plane.getAttribute('position'))
    PARTS.forEach((name, i) => geometry.setAttribute(name, this.parts[i]))
    geometry.instanceCount = 0
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      defines: { POWER: bloom ? '1.7' : '1.2' }, uniforms, vertexShader: patchVertex, fragmentShader: patchFragment, side: DoubleSide, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  add(now: number, { kind, at, half, life, colour, turn = 0, strength = 1, wait = 0 }: Patch) {
    const [place, course, tint] = this.parts
    place.setXYZW(this.next, at.x, at.y, at.z, turn)
    course.setXYZW(this.next, now + wait, life, half, PATCH[kind])
    tint.setXYZW(this.next, colour.r, colour.g, colour.b, strength)
    for (const part of this.parts) part.needsUpdate = true
    this.mesh.geometry.instanceCount = Math.max(this.mesh.geometry.instanceCount, this.next + 1)
    this.next = (this.next + 1) % ROOM
  }

  clear() {
    this.next = 0
    this.mesh.geometry.instanceCount = 0
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
