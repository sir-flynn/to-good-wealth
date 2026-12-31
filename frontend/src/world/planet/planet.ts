import { Color, Matrix3, type Matrix4, Mesh, PerspectiveCamera, type Quaternion, Scene, ShaderMaterial, type Texture, Vector2, Vector3, Vector4, type WebGLRenderer } from 'three'
import { EARTH } from '../globe/enamel'
import type { MapEntry } from '../maps/catalogue'
import type { LoadedMap } from '../maps/upload'
import { isOwn, type Lie, lieOf } from '../maps/where'
import { type Spot, toPlace } from './axes'
import { createSheet, type Weave } from './sheet'
import { FRAGMENT, VERTEX } from './shaders'

/** A finer map begins to come in when the way left is this many times half its width. */
const SOON = 6.2
/** It is all there once the way left has shrunk by this much more. */
const FADES_OVER = 1.75
/** How many maps are drawn from at a time. */
const AT_ONCE = 4

/** A row of lights as wide as the building: half its length, how far its ends bend back, and how far it stands forward, in metres. */
export type Front = readonly [half: number, bend: number, forward: number, /** Which way it runs, in radians to the north of east. */ way?: number]

/** The lens, with how far the middle of the picture is moved aside, as shares of its width and height. */
export interface Lens { fov: number; aspect: number; shift: readonly [x: number, y: number] }

export function setLens(camera: PerspectiveCamera, { fov, aspect, shift: [x, y] }: Lens, near: number, far: number) {
  Object.assign(camera, { fov, aspect, near, far })
  camera.setViewOffset(aspect, 1, -x * aspect, -y, aspect, 1) // which also works out the projection
}

/** Which maps are drawn at a distance, from the widest, and how far each has faded in. `halves` are half their widths, the whole world first. */
export function choose(halves: readonly number[], metres: number) {
  let nearest = halves.length - 1
  while (nearest > 0 && metres > halves[nearest] * SOON) nearest--
  const from = Math.max(0, nearest - AT_ONCE + 1)
  return Array.from({ length: AT_ONCE }, (_, i) => {
    const map = Math.min(halves.length - 1, from + i)
    const t = Math.min(1, Math.max(0, Math.log((halves[map] * SOON) / metres) / Math.log(FADES_OVER)))
    return { map, show: i === 0 ? 1 : from + i > nearest ? 0 : t * t * (3 - 2 * t) }
  })
}

const number = (value = 0) => ({ value })
const vector = () => ({ value: new Vector3() })
const colour = () => ({ value: new Color() })
const picture = () => ({ value: null as Texture | null })

const uniformsFor = (back: Matrix4, height: number, [long, bend, forward, way = 0]: Front, cloud: Texture | null) => {
  const e = back.elements
  return {
    uScale: number(1), uRise: number(1), uDatum: number(height), uAim: vector(), uEye: vector(), uInner: number(), uWorld: number(1),
    uBack: { value: [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]] },
    uHalf: { value: new Vector4() }, uShow: { value: new Vector4() }, uSteep: { value: new Vector4() }, uCloud: { value: cloud },
    uA0: picture(), uA1: picture(), uA2: picture(), uA3: picture(), uB0: picture(), uB1: picture(), uB2: picture(), uB3: picture(),
    uL0: picture(), uL1: picture(), uL2: picture(), uL3: picture(),
    uSun: vector(), uSunCol: colour(), uSkyCol: colour(), uSoil: colour(), uKey: vector(), uFog: colour(), uFogAt: vector(), uAir: colour(),
    uReal: number(1), uSeaReal: number(1), uLandReal: number(1), uWire: number(), uHome: number(), uFront: { value: new Vector3(long, bend, forward) }, uAcross: { value: new Vector2(Math.cos(way), Math.sin(way)) },
    uStride0: { value: new Vector4() }, uStride1: { value: new Vector4() }, uStride2: { value: new Vector4() }, uStride3: { value: new Vector4() },
    uAtX: { value: new Vector4() }, uAtZ: { value: new Vector4() }, uBends: { value: new Vector4() }, uBall0: { value: new Matrix3() }, uBall1: { value: new Matrix3() }, uBall2: { value: new Matrix3() },
    uBump: number(1), uNight: number(1), uClouds: number(), uExposure: number(1), uRim: number(), uGrain: number(0.3), uViolet: number(),
    uMade: number(1.8), uContrast: number(0.55), uCinema: number(),
  }
}
export type PlanetUniforms = ReturnType<typeof uniformsFor>

export interface Planet {
  readonly scene: Scene
  readonly camera: PerspectiveCamera
  readonly uniforms: PlanetUniforms
  /** Metres. `eye` is the camera from what it aims at, `at`, which is measured from the place. */
  aim(at: Vector3, eye: Vector3, turn: Quaternion, left: number, lens: Lens): void
  /** Draws it onto whatever is being drawn to. */
  draw(gl: WebGLRenderer): void
  dispose(): void
}

const STRAIGHT: Lie = { x: 0, z: 0, step: [1, 0, 0, 1], ball: null }

/** The planet as seen on the way down, about one place. The maps are the whole world first and then nearer. Neighbours share some, so the place need not be in the middle of any. */
export function createPlanet(spot: Spot, entries: MapEntry[], maps: LoadedMap[], front: Front, weave: Weave): Planet {
  const uniforms = uniformsFor(toPlace(spot).transpose(), spot.height, front, maps[0].cloud)
  const { geometry, between } = createSheet(weave)
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, toneMapped: false })
  const ball = new Mesh(geometry, material)
  ball.frustumCulled = false
  const scene = new Scene()
  scene.add(ball)
  const camera = new PerspectiveCamera()
  const halves = entries.map(({ half }) => half)
  const lies = entries.map((map, i) => (i === 0 || isOwn(map, spot) ? STRAIGHT : lieOf(map, spot))) // the whole world is found by the turn of the ball alone
  const slots = ([0, 1, 2, 3] as const).map(i => ({ look: uniforms[`uA${i}`], lie: uniforms[`uB${i}`], land: uniforms[`uL${i}`], stride: uniforms[`uStride${i}`] }))
  const balls = [uniforms.uBall0, uniforms.uBall1, uniforms.uBall2]

  return {
    scene, camera, uniforms,
    aim(at, eye, turn, left, lens) {
      const unit = 1 / left
      const height = Math.max(2, at.y + eye.y)
      uniforms.uScale.value = unit
      uniforms.uAim.value.copy(at)
      camera.position.copy(uniforms.uEye.value.copy(eye).multiplyScalar(unit))
      camera.quaternion.copy(turn)
      setLens(camera, lens, 0.03, 40 + Math.sqrt(2 * EARTH * height + height * height) * 1.6 * unit)
      camera.updateMatrixWorld()
      const horizon = (Math.acos(EARTH / (EARTH + height)) * 1.25 + 0.02) * EARTH
      uniforms.uInner.value = between(left * 0.004, horizon) * 1.0001
      const chosen = choose(halves, left)
      chosen.forEach(({ map, show }, i) => {
        slots[i].look.value = maps[map].look
        slots[i].lie.value = maps[map].lie
        slots[i].land.value = maps[map].land
        const { x, z, step, ball } = lies[map]
        slots[i].stride.value.set(...step)
        uniforms.uAtX.value.setComponent(i, x)
        uniforms.uAtZ.value.setComponent(i, z)
        uniforms.uBends.value.setComponent(i, ball ? 1 : 0)
        if (ball) balls[i].value.fromArray(ball)
        uniforms.uHalf.value.setComponent(i, halves[map])
        uniforms.uSteep.value.setComponent(i, entries[map].steep)
        uniforms.uShow.value.setComponent(i, show)
      })
      uniforms.uWorld.value = chosen[0].map === 0 ? 1 : 0
    },
    draw(gl) { gl.render(scene, camera) },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
