import {
  BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, type IUniform, MathUtils, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3,
} from 'three'
import type { Spot } from '../../spaces'
import { CROSS_MS } from '../../timing'
import { LAMPLIGHT } from '../colours'
import { ribbonAt } from './ribbonPath'
import { ribbonFragment, ribbonVertex } from './ribbonShader'

const STEPS = 260
const CROSSING = CROSS_MS / 1000
const ROUND = 2.9
const LINGER = 1.6
export const RIBBON_SECONDS = CROSSING + ROUND + LINGER

/** How far the light has run by a moment: with the piece as it crosses, then once round the outer ring. */
export function reachedBy(age: number): number {
  if (age < CROSSING) return MathUtils.smoothstep(age, 0, CROSSING)
  const t = Math.min(1, (age - CROSSING) / ROUND)
  return 1 + t * t * (3 - 2 * t)
}

/** A band of light that runs out from The Grind with the piece that is leaving it. */
export class Ribbon {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>
  private lit = Infinity

  constructor(bloom: boolean, lamps: IUniform<number>) {
    const geometry = new BufferGeometry()
    const count = (STEPS + 1) * 2
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
    geometry.setAttribute('onward', new BufferAttribute(new Float32Array(count * 3), 3))
    geometry.setAttribute('weave', new BufferAttribute(Float32Array.from({ length: count * 2 }, (_, i) => (i % 2 ? ((i >> 2) / STEPS) * 2 : i % 4 ? 1 : -1)), 2))
    geometry.setIndex(Array.from({ length: STEPS }, (_, i) => [0, 1, 2, 2, 1, 3].map(corner => i * 2 + corner)).flat())
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      defines: { POWER: bloom ? '2.1' : '1.' },
      uniforms: { lamps, colour: { value: new Color() }, warm: { value: LAMPLIGHT }, reached: { value: 0 }, left: { value: 1 }, width: { value: 0.1 } },
      vertexShader: ribbonVertex, fragmentShader: ribbonFragment, side: DoubleSide, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    this.mesh.visible = false
  }

  light(now: number, from: Spot, colour: string, width: number) {
    const { position, onward } = this.mesh.geometry.attributes as Record<string, BufferAttribute>
    const here = new Vector3()
    const next = new Vector3()
    for (let i = 0; i <= STEPS; i++) {
      const along = (i / STEPS) * 2
      ribbonAt(from, along, here)
      ribbonAt(from, Math.min(2, along + 0.004), next).sub(ribbonAt(from, Math.max(0, along - 0.004))).normalize()
      for (const edge of [0, 1]) {
        position.setXYZ(i * 2 + edge, here.x, here.y, here.z)
        onward.setXYZ(i * 2 + edge, next.x, next.y, next.z)
      }
    }
    position.needsUpdate = onward.needsUpdate = true
    this.mesh.material.uniforms.colour.value.set(colour)
    this.mesh.material.uniforms.width.value = width
    this.lit = now
  }

  advance(now: number) {
    const age = now - this.lit
    this.mesh.visible = age >= 0 && age < RIBBON_SECONDS
    if (!this.mesh.visible) return
    const { reached, left } = this.mesh.material.uniforms
    reached.value = reachedBy(age)
    left.value = 1 - MathUtils.smoothstep(age, CROSSING + ROUND * 0.8, RIBBON_SECONDS)
  }

  clear() {
    this.lit = Infinity
    this.mesh.visible = false
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
