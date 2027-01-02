import { type IUniform, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3, Vector4 } from 'three'
import { finish } from '../../../models/sculpt/finish'
import { BALCONY, LAMPS, TABLE } from '../seats'
import { AIR } from './air.glsl'

/** What `pattern` means here, where nothing is of the board's own materials. */
export const WEAVE = { linen: 1, skin: 2, wool: 3, silk: 4 } as const
export const linen = finish('#e9e1dc', 0.86, { pattern: WEAVE.linen })
export const brass = finish('#efd08a', 0.2, { metalness: 1 })
export const paleBrass = finish('#f5e3b8', 0.24, { metalness: 1 })

/** How each guest moves just now. All of them are one shape on the graphics card, so this says which part of it goes where. */
export interface Sway {
  /** Forwards, to the side, the turn of the head and its nod. */
  uSway: IUniform<Vector4[]>
  /** The neck, about which a head turns. */
  uNeck: IUniform<Vector3[]>
  /** Which way they face, and how far an arm with a glass is raised. */
  uFacing: IUniform<Vector3[]>
  uElbow: IUniform<Vector3[]>
}

const SWAY = /* glsl */ `
attribute vec4 joint; // whose it is, and how much it goes with the body, the head and the arm
uniform vec4 uSway[9]; uniform vec3 uNeck[9]; uniform vec3 uFacing[9]; uniform vec3 uElbow[9];
mat3 about(vec3 a, float r) { float s = sin(r), c = cos(r), k = 1. - c;
  return mat3(a.x * a.x * k + c, a.x * a.y * k + a.z * s, a.x * a.z * k - a.y * s, a.x * a.y * k - a.z * s, a.y * a.y * k + c, a.y * a.z * k + a.x * s, a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, a.z * a.z * k + c); }
void sway(inout vec3 at, inout vec3 n) {
  int who = int(joint.x + .5);
  vec4 s = uSway[who]; vec3 facing = uFacing[who], ahead = vec3(facing.x, 0., facing.y), aside = vec3(facing.y, 0., -facing.x);
  if (joint.z > 0.) { mat3 m = about(vec3(0., 1., 0.), s.z * joint.z) * about(aside, s.w * joint.z); at = uNeck[who] + m * (at - uNeck[who]); n = m * n; }
  if (joint.w > 0.) { mat3 m = about(aside, -facing.z * joint.w); at = uElbow[who] + m * (at - uElbow[who]); n = m * n; }
  float high = max(0., at.y - .55) * joint.y;
  at += (ahead * s.x + aside * s.y) * high * (.6 + high);
}
`
const BEGIN = '#include <begin_vertex>'
const NORMAL = '#include <beginnormal_vertex>'
const moved = (vertex: string, hasNormals: boolean) => {
  const shader = vertex.replace('#include <common>', `#include <common>\n${SWAY}`)
  return hasNormals
    ? shader.replace(NORMAL, 'vec3 objectNormal = normal; vec3 swayed = position; sway(swayed, objectNormal);').replace(BEGIN, 'vec3 transformed = swayed;')
    : shader.replace(BEGIN, 'vec3 transformed = position; vec3 still = vec3(0., 1., 0.); sway(transformed, still);')
}

const lamps = LAMPS.map(([x, z]) => `vec2(${x.toFixed(3)}, ${z.toFixed(3)})`).join(', ')
/** Light of the small lamps on the cloth and on whoever sits by them, and the shade beneath the table and between the chairs. */
export const LAMPLIGHT = /* glsl */ `
const vec2 LAMPS[10] = vec2[10](${lamps});
vec3 lampLight(vec3 at, vec3 n) {
  float sum = 0.;
  for (int i = 0; i < 10; i++) { vec3 to = vec3(LAMPS[i].x, ${(TABLE.top + 0.2).toFixed(2)}, LAMPS[i].y) - at; float d = dot(to, to); sum += max(0., dot(n, to) / sqrt(d) * .75 + .25) / (.035 + d); }
  return vec3(1., .50, .19) * sum * .06;
}
float openAt(vec3 at, vec3 n) {
  float out_ = length(max(abs(at.xz) - ${TABLE.half.toFixed(2)}, 0.)), low = 1. - smoothstep(.05, .95, at.y);
  float seat = exp(-out_ * 1.5) * low * (1. - smoothstep(${(BALCONY.half - 1).toFixed(2)}, ${BALCONY.half.toFixed(2)}, max(abs(at.x), abs(at.z))));
  return 1. - .72 * seat * (1. - .5 * max(0., n.y));
}
`

/** One material for everything solid on the balcony: each point of a shape says itself what it is made of. The sky lights it by the same few lines that draw it. */
export function solidMaterial(sway?: Sway): MeshStandardMaterial {
  const solid = new MeshStandardMaterial({ vertexColors: true })
  solid.customProgramCacheKey = () => `dinner-${Boolean(sway)}`
  solid.onBeforeCompile = (shader) => {
    if (sway) Object.assign(shader.uniforms, sway)
    const vertex = sway ? moved(shader.vertexShader, true) : shader.vertexShader
    shader.vertexShader = vertex
      .replace('#include <common>', '#include <common>\nattribute vec4 surface; varying vec4 vSurface; varying vec3 vWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSurface = surface; vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vSurface; varying vec3 vWorld;\n${AIR}\n${LAMPLIGHT}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float weave = vSurface.w;
        if (weave > 2.5 && weave < 3.5) diffuseColor.rgb *= .86 + .28 * noise(vWorld.xy * 260. + vWorld.z * 190.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vSurface.z;')
      .replace('#include <lights_fragment_maps>', /* glsl */ `
        vec3 facing = inverseTransformDirection(geometryNormal, viewMatrix), off = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
        vec3 spark = reflectedLight.directSpecular;
        reflectedLight.directSpecular = spark * min(1., 1.9 / max(1e-4, max(spark.r, max(spark.g, spark.b)))); // a spark, and not a blot of light
        float open = openAt(vWorld, facing);
        vec3 glow = lampLight(vWorld, facing);
        irradiance += PI * (allRound(facing) * open + glow);
        radiance += mirrored(off, material.roughness) * mix(.25, 1., open) + glow * .5;
        // thin white cloth lets some of the sun through, and skin and wool catch it along their edge
        vec3 from = inverseTransformDirection(geometryViewDir, viewMatrix);
        float rim = pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 3.) * max(0., dot(-from, SUN) * .5 + .5);
        if (weave > .5) reflectedLight.directDiffuse += vec3(1., .66, .42) * rim * open * (weave < 1.5 ? .05 : .34) * (.25 + diffuseColor.rgb);
        if (weave > .5 && weave < 1.5) reflectedLight.indirectDiffuse += vec3(1., .74, .55) * .11 * max(0., -dot(facing, SUN)) * open;
      `)
  }
  return solid
}

/** So that the shadows of guests move with them. */
export function swayingDepth(sway: Sway): MeshDepthMaterial {
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sway)
    shader.vertexShader = moved(shader.vertexShader, false)
  }
  return depth
}
