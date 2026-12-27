import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, type IUniform, PlaneGeometry, ShaderMaterial, Sphere, Vector3 } from 'three'
import { uniforms } from '../../environment/atmosphere'
import { waterTime } from '../materials/solid'
import { seeded } from '../sculpt/random'
import type { FireLine } from './fireLines'

/** How far above the bed the last of them goes out, in heights of the flames. */
const RISE = 2.4

const VERTEX = /* glsl */ `
attribute vec4 seed;
uniform vec3 uSize;
uniform float uTime, wind;
varying vec2 vCorner;
varying float vHeat;
void main() {
  float clock = uTime * (.22 + .2 * seed.y) + seed.z * 9.;
  float age = fract(clock);
  float turn = seed.w * 6.28 + floor(clock) * 2.4;
  vec3 at = vec3((fract(seed.x + floor(clock) * .381) - .5) * uSize.x * .96, age * (.7 + .3 * seed.w) * uSize.y * ${RISE.toFixed(1)}, (seed.y - .5) * uSize.z * .4);
  at.x += (sin(age * 9. + turn) * .014 + wind * .05 * age) * age;
  at.z += cos(age * 7. + turn) * .018 * age;
  // only some of them ever catch
  vHeat = smoothstep(0., .08, age) * pow(1. - age, 1.5) * step(.55, fract(seed.w * 7.3 + floor(clock) * .618));
  vCorner = position.xy * 2.;
  vec4 seen = modelViewMatrix * vec4(at, 1.);
  float scale = length(modelMatrix[0].xyz);
  seen.xy += position.xy * scale * (.0022 + .0016 * seed.z) * vec2(1., 1.9);
  gl_Position = projectionMatrix * seen;
}`

const FRAGMENT = /* glsl */ `
uniform float uBurn;
varying vec2 vCorner;
varying float vHeat;
void main() {
  float dot2 = dot(vCorner, vCorner);
  gl_FragColor = vec4(mix(vec3(1., .16, .02), vec3(1., .5, .16), vHeat) * smoothstep(1., 0., dot2) * vHeat * 9. * uBurn, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function createSparkGeometry(count: number, { length, height }: FireLine): InstancedBufferGeometry {
  const plane = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = plane.index
  geometry.setAttribute('position', plane.getAttribute('position'))
  const random = seeded(17)
  geometry.setAttribute('seed', new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, random), 4))
  geometry.instanceCount = count
  // the shader moves them, so three cannot work out for itself how far they reach
  geometry.boundingSphere = new Sphere(new Vector3(0, (height * RISE) / 2, 0), Math.hypot(length / 2, height * RISE))
  return geometry
}

export const createSparkMaterial = ({ length, height, depth }: FireLine, burn: IUniform<number>): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: { uSize: { value: new Vector3(length, height, depth) }, uBurn: burn, uTime: waterTime, wind: uniforms.wind },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
