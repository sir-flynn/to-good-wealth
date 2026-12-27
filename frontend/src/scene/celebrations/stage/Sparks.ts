import {
  type Color, CustomBlending, DoubleSide, DynamicDrawUsage, Group, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, type IUniform,
  Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, type Vector3,
} from 'three'
import { SHAPE, sparkFragment, sparkVertex } from './sparkShader'

export interface Spark {
  from: Vector3
  velocity: Vector3
  life: number
  colour: Color
  size: number
  /** Seconds until it is lit. */
  wait?: number
  drag?: number
  fall?: number
  tail?: number
  shape?: keyof typeof SHAPE
  /** Where it ends up, if it is drawn to somewhere. */
  goal?: Vector3
}

const PARTS = ['lit', 'thrown', 'tint', 'goal', 'manner']
const STRIDE = PARTS.length * 4
const LEAST_DRAG = 0.01 // the shader divides by it

export interface SparkLook {
  room: number
  /** Whether bright things glow by themselves on this level. */
  bloom: boolean
  reflection: boolean
}

/** Every loose light in the air, in one draw, and in one more for their reflection where the water has no mirror. */
export class Sparks {
  readonly group = new Group()
  private readonly geometry = new InstancedBufferGeometry()
  private readonly materials: ShaderMaterial[]
  private readonly buffer: InstancedInterleavedBuffer
  private readonly room: number
  private next = 0

  constructor({ room, bloom, reflection }: SparkLook, uniforms: Record<string, IUniform>) {
    this.room = room
    this.buffer = new InstancedInterleavedBuffer(new Float32Array(room * STRIDE), STRIDE)
    this.buffer.setUsage(DynamicDrawUsage)
    const plane = new PlaneGeometry(1, 1)
    this.geometry.index = plane.index
    this.geometry.setAttribute('position', plane.getAttribute('position'))
    PARTS.forEach((name, i) => this.geometry.setAttribute(name, new InterleavedBufferAttribute(this.buffer, 4, i * 4)))
    this.geometry.instanceCount = 0
    const defines = bloom ? { WIDTH: '1.', POWER: '2.5', GLOW: '1.' } : { HALO: 1, WIDTH: '2.', POWER: '1.35', GLOW: '.4' }
    this.materials = (reflection ? [{}, { WATER: 1 }] : [{}]).map(extra => new ShaderMaterial({
      defines: { ...defines, ...extra }, uniforms, vertexShader: sparkVertex, fragmentShader: sparkFragment, side: DoubleSide, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }))
    for (const material of this.materials) {
      const mesh = new Mesh(this.geometry, material)
      mesh.frustumCulled = false
      mesh.renderOrder = 6
      this.group.add(mesh)
    }
  }

  /** The oldest makes way when there is no more room. */
  add(now: number, { from, velocity, life, colour, size, wait = 0, drag = LEAST_DRAG, fall = 0, tail = 0, shape = 'spark', goal }: Spark) {
    const start = this.next * STRIDE
    this.buffer.array.set([
      from.x, from.y, from.z, now + wait, velocity.x, velocity.y, velocity.z, life, colour.r, colour.g, colour.b, size,
      goal?.x ?? 0, goal?.y ?? 0, goal?.z ?? 0, goal ? 1 : 0, Math.max(LEAST_DRAG, drag), fall, tail, SHAPE[shape],
    ], start)
    this.buffer.addUpdateRange(start, STRIDE)
    this.buffer.needsUpdate = true
    this.geometry.instanceCount = Math.max(this.geometry.instanceCount, this.next + 1)
    this.next = (this.next + 1) % this.room
  }

  clear() {
    this.next = 0
    this.geometry.instanceCount = 0
  }

  dispose() {
    this.geometry.dispose()
    for (const material of this.materials) material.dispose()
  }
}
