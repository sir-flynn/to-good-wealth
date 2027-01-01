import { type IUniform, Matrix4, type MeshStandardMaterial, Vector3, Vector4 } from 'three'
import type { Preset } from '../../../settings/quality'
import { wallsByDay, WITHOUT_LAMPS } from '../../materials/glass'
import { createSolidMaterial, waterTime } from '../../materials/solid'
import { day } from '../daylight'
import { GIVES_WAY, ROSE } from '../sunlit'
import { MOST_LIGHT, ZONE_STEPS } from './bake'
import { ROOMS } from './names'

/** Lamps, drops and fire as a polished floor throws them back: where they hang, and how strongly. */
const GLINTS: [x: number, y: number, z: number, strength: number, room: number][] = [
  [-1.7, 0.6, -4.3, 1.1, 0], [-1.46, 0.6, -4.3, 1.1, 0], [-1.22, 0.6, -4.3, 1.1, 0], [-2.05, 0.95, -3.5, 0.7, 0],
  [0.35, 0.96, -3.08, 0.8, 1], [0.66, 0.96, -3.08, 0.8, 1], [0.97, 0.96, -3.08, 0.8, 1], [0.1, 1.3, -3.74, 0.9, 1],
  [3.88, 1.01, -3.2, 0.8, 3], [4.32, 1.01, -3.2, 0.8, 3], [4.76, 1.01, -3.2, 0.8, 3],
  [1.2, 2.25, -2.5, 0.8, 8], [-1.7, 2.02, -2.6, 0.5, 6], [0.1, 2.1, -3.74, 0.8, 7],
]

/** How brightly the day is drawn in the rooms, on the terrace, and where the sun falls through a skylight. */
const DAY = { inside: '2.5', outside: '.55', sun: '1.3' }

const VERTEX_HEAD = /* glsl */ `
attribute vec4 light;
attribute vec4 place;
attribute vec4 day;
uniform vec3 uDaySky;
uniform vec3 uDaySun;
uniform float uGain;
uniform float uRooms[${ROOMS.length}];
varying vec4 vLamplight;
varying vec3 vRoom;
`
const VERTEX_BODY = /* glsl */ `
vSurface = vec4(surface.xy / 255., surface.z / 50., surface.w);
{
  float room = place.x / ${ZONE_STEPS.toFixed(1)};
  int from = int(room);
  float power = mix(uRooms[from], uRooms[min(from + 1, ${ROOMS.length - 1})], fract(room));
  float fire = place.y / 255.;
  vLamplight = vec4(light.rgb * light.rgb * ${MOST_LIGHT.toFixed(1)} * power, light.a);
  // the day rides along with the lamplight, and so costs nothing more at each point of the picture
  vLamplight.rgb += (day.rgb * day.rgb * uDaySky * (place.w > 0. ? ${DAY.inside} : ${DAY.outside}) + day.a * day.a * uDaySun * ${DAY.sun}) / uGain;
  vRoom = vec3(power, fire * fire * ${MOST_LIGHT.toFixed(1)}, place.w / 255.);
  vPolish = place.z / 255.;
}
`

/** How brightly the lamplight is drawn. The lake looks up at ceilings, which are kept dim for whoever looks in, and would mirror a dark house. */
const GAIN = { eye: 2.1, lake: 11 }

const FRAGMENT_HEAD = /* glsl */ `
uniform float uGain;
uniform float uByDay;
uniform vec3 uDaySky;
varying vec4 vLamplight;
varying vec3 vRoom;
varying float vPolish;
uniform float uFire;
#ifdef POLISHED
uniform vec4 uGlints[${GLINTS.length}];
uniform vec3 uEye;
/** Each lamp as a soft streak below itself, longer the further it hangs from the floor. */
float glinting() {
  vec3 ray = normalize(vLocal - uEye);
  ray.y = -ray.y;
  float sum = 0.;
  for (int i = 0; i < ${GLINTS.length}; i++) {
    vec3 to = uGlints[i].xyz - vLocal;
    float along = dot(to, ray);
    if (along < 0. || along > 3.2) continue;
    vec3 off = to - ray * along;
    vec2 miss = vec2(length(off.xz), off.y) / (.022 + along * vec2(.045, .3));
    sum += uGlints[i].w * exp(-dot(miss, miss)) / (1. + along * 1.4);
  }
  return sum * (.25 + .75 * pow(1. - abs(ray.y), 3.));
}
#endif
`

/** Light that was worked out beforehand falls on a thing in its own colours, whatever pattern they have by now. */
const LAMPLIGHT = /* glsl */ `
{
  float flicker = 1. + .1 * sin(uTime * 7.3 + vLocal.x * 3.) * sin(uTime * 3.1) + .06 * sin(uTime * 12.7 + vLocal.z * 5.);
  if (pattern != 3) totalEmissiveRadiance += diffuseColor.rgb * (vLamplight.rgb * uGain + vec3(1., .34, .08) * vRoom.y * uFire * flicker);
  #ifdef POLISHED
    if (vPolish > 0.) totalEmissiveRadiance += vec3(1., .6, .3) * glinting() * vPolish * 1.2;
  #endif
}
`

/** The sky and the sun reach a room only through its glass. An eye that has got used to the lamps sees less of the dusk behind them. */
const DAYLIGHT = /* glsl */ `
if (pattern != 3) {
  float day = vLamplight.a;
  float reached = smoothstep(.02, .42, day);
  float used = mix(1., .42, uFire * vRoom.z);
  used *= 1. - uByDay * .75 * vRoom.z; // by day the rooms have light that was worked out for them
  reflectedLight.directDiffuse *= mix(.1, 1., reached) * used;
  reflectedLight.directSpecular *= reached;
  reflectedLight.indirectDiffuse *= min(1., .1 + day * 1.25) * used;
  reflectedLight.indirectSpecular *= min(1., day * 1.3);
  if (uByDay > 0. && vRoom.z < .5) { ${GIVES_WAY} }
}
`

export interface RoomsMaterial {
  material: MeshStandardMaterial
  shelter: ReturnType<typeof createSolidMaterial>['shelter']
  /** How brightly the lamps of each room burn, in the order of ROOMS. */
  rooms: IUniform<Float32Array>
  fire: IUniform<number>
}

/** The material of every model, for a sculpture that knows the light that falls on it. */
export function createRoomsMaterial({ detail, surface }: Pick<Preset, 'detail' | 'surface'>, polished: boolean): RoomsMaterial {
  const { material, lamps, shelter } = createSolidMaterial(detail, surface, 1)
  lamps.value = 1 // each room has its own
  const rooms: IUniform<Float32Array> = { value: new Float32Array(ROOMS.length) }
  const fire: IUniform<number> = { value: 0 }
  const eye: IUniform<Vector3> = { value: new Vector3() }
  const gain: IUniform<number> = { value: GAIN.eye }
  const glints = GLINTS.map(([x, y, z]) => new Vector4(x, y, z, 0))
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey.bind(material)]
  if (polished) material.defines = { ...material.defines, POLISHED: '' }
  material.customProgramCacheKey = () => `${key()} rooms ${polished}`
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    Object.assign(shader.uniforms, { uRooms: rooms, uFire: fire, uEye: eye, uGain: gain, uByDay: wallsByDay, uDaySky: day.sky, uDaySun: day.sun, uGlints: { value: glints }, uTime: waterTime })
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${VERTEX_HEAD}varying float vPolish;\nvoid main() {`)
      .replace('vSurface = surface;', VERTEX_BODY)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${FRAGMENT_HEAD}\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', `if (uByDay > 0. && vRoom.z < .5 && (pattern == 1 || pattern == 8)) ${ROSE}#include <roughnessmap_fragment>`)
      .replace('* vSurface.z * uLamps;', `* vSurface.z * vRoom.x;\n${LAMPLIGHT}`)
      .replace('#include <lights_fragment_begin>', WITHOUT_LAMPS) // the rooms have light of their own already
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${DAYLIGHT}`)
  }
  const update = material.onBeforeRender
  material.onBeforeRender = function (...args) {
    update.apply(material, args)
    const [, , camera, , object] = args
    eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(toHouse.copy(object.matrixWorld).invert())
    gain.value = eye.value.y < 0 ? GAIN.lake : GAIN.eye // the mirror of the lake looks from as far below the water
    GLINTS.forEach(([, , , strength, room], i) => { glints[i].w = strength * (i < 3 ? fire.value : rooms.value[room]) })
  }
  return { material, shelter, rooms, fire }
}
const toHouse = new Matrix4()
