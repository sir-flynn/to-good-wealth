import { CustomBlending, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, type Vector3 } from 'three'
import { poolFragment, poolVertex, shaftFragment, shaftVertex } from './beaconShader'

/** It lands, opens, holds and closes in this long. */
export const BEACON_SECONDS = 1.8
/** The still light of somebody who has asked for less motion comes and goes slowly. */
export const STILL_SECONDS = 3.5
/** Over everything on the ground, and the sparks and patches of a celebration. */
const LAST = 20

const soft = (from: number, to: number, at: number) => MathUtils.smoothstep(at, from, to)

/** One soft shaft of light from the sky over the place that has changed. It is ready before the first, and draws nothing while there is none. */
export class Beacon {
  readonly group = new Group()
  /** How much light it throws just now on what stands under it, 0 to 1. */
  light = 0
  private readonly uniforms = {
    open: { value: 0 }, fall: { value: 0 }, on: { value: 0 }, time: { value: 0 }, ring: { value: 0 }, power: { value: 1 },
  }
  private readonly shaft: Mesh<CylinderGeometry, ShaderMaterial>
  private readonly pool: Mesh<PlaneGeometry, ShaderMaterial>

  constructor(bloom: boolean) {
    const look = {
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    } as const
    this.uniforms.power.value = bloom ? 1.15 : 0.28 // with no finishing passes it goes straight to the screen, and would burn out
    this.shaft = new Mesh(new CylinderGeometry(0.72, 0.5, 1, 48, 1, true).translate(0, 0.5, 0), new ShaderMaterial({ ...look, vertexShader: shaftVertex, fragmentShader: shaftFragment }))
    this.pool = new Mesh(new PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new ShaderMaterial({
      ...look, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: poolVertex, fragmentShader: poolFragment,
    }))
    for (const mesh of [this.shaft, this.pool]) Object.assign(mesh, { frustumCulled: false, renderOrder: LAST })
    this.group.add(this.shaft, this.pool)
    this.group.name = 'beacon'
    this.group.visible = false
  }

  /** Where it is to fall: `wide` at the foot, and `high` enough to come from the sky. */
  aim(at: Vector3, wide: number, high: number) {
    this.group.position.copy(at)
    this.shaft.scale.set(wide, high, wide)
    this.pool.scale.set(wide, 1, wide)
    this.pool.position.y = wide * 0.02
  }

  /** Puts it as it is so many seconds after it began. `still` only fades in where it stands. */
  show(seconds: number, still = false) {
    const lasts = still ? STILL_SECONDS : BEACON_SECONDS
    this.group.visible = seconds >= 0 && seconds < lasts
    if (!this.group.visible) {
      this.light = 0
      return
    }
    const { open, fall, on, time, ring } = this.uniforms
    const closing = still ? 1 - soft(1.8, lasts, seconds) : 1 - soft(1.3, 1.8, seconds)
    on.value = still ? soft(0, 0.9, seconds) * closing * 0.75 : closing
    fall.value = still ? 1.2 : soft(0, 0.3, seconds) * 1.2
    open.value = still ? 1 : soft(0.26, 0.72, seconds) * (0.25 + 0.75 * closing)
    time.value = still ? 0 : seconds
    ring.value = still ? 0 : MathUtils.clamp((seconds - 0.62) / 1.1, 0, 1)
    this.light = open.value * on.value
  }

  dispose() {
    for (const mesh of [this.shaft, this.pool]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
