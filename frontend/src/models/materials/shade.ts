import { type BufferGeometry, DataTexture, type IUniform, LinearFilter, type MeshStandardMaterial, RedFormat, Vector3, Vector4 } from 'three'
import { type Shelter, TALLEST } from '../sculpt/shelter'

/** How far the light is followed, in the model's own units: as far as the tallest dream throws its shade over its own ground. */
const FURTHEST = 2.6
/** What is left of the light in full shade: the fill, which comes from elsewhere. */
const LEFT = 0.2

const HEAD = /* glsl */ `
uniform sampler2D uCrowns;
uniform vec4 uCrownSpan;
uniform vec3 uShadeFrom;
/** How much of the sun or moon reaches a point, by looking towards it over the model as seen from above. */
float sunReaches(vec3 place, vec3 face) {
  vec3 ray = normalize(vec3(uShadeFrom.x, max(uShadeFrom.y, .16), uShadeFrom.z));
  vec3 from = place + face * .05;
  float lit = 1.;
  for (int i = 0; i < SHADE_STEPS; i++) {
    float t = (float(i) + 1.) / float(SHADE_STEPS);
    float far = .03 + t * t * ${FURTHEST.toFixed(1)};
    vec3 at = from + ray * far;
    vec2 seen = (at.xz - uCrownSpan.xy) * uCrownSpan.zw;
    if (at.y > ${TALLEST.toFixed(2)} || seen != clamp(seen, 0., 1.)) break;
    float over = textureLod(uCrowns, seen, 0.).r * ${TALLEST.toFixed(2)} - at.y;
    lit = min(lit, 1. - smoothstep(0., .03 + far * .07, over)); // softer the further off it falls from
  }
  return lit;
}
`

const LIGHT = /* glsl */ `
float sunlit = mix(${LEFT}, 1., sunReaches(vLocal, vLocalNormal * faceDirection));
reflectedLight.directDiffuse *= sunlit;
reflectedLight.directSpecular *= sunlit;
`

export interface Shade {
  /** Where the sun or moon stands, as the model sees it. */
  from: IUniform<Vector3>
  /** Tells the shade which model this is. */
  cast: (geometry: BufferGeometry) => void
}

const OPEN = new DataTexture(new Uint8Array(1), 1, 1, RedFormat)
OPEN.needsUpdate = true
const pictures = new WeakMap<BufferGeometry, DataTexture>()

function pictureOf(geometry: BufferGeometry, { crowns, columns, rows }: Shelter): DataTexture {
  let picture = pictures.get(geometry)
  if (!picture) {
    picture = new DataTexture(crowns, columns, rows, RedFormat)
    picture.minFilter = picture.magFilter = LinearFilter
    picture.unpackAlignment = 1
    picture.needsUpdate = true
    pictures.set(geometry, picture)
    geometry.addEventListener('dispose', () => {
      picture?.dispose()
      pictures.delete(geometry)
    })
  }
  return picture
}

/** Has a model throw its own shade on itself, for one that stands beyond the reach of the shadow map. Call before the material is made to take rain. */
export function shaded(material: MeshStandardMaterial, steps: number): Shade {
  const uCrowns: IUniform<DataTexture> = { value: OPEN }
  const uCrownSpan: IUniform<Vector4> = { value: new Vector4(0, 0, 1, 1) }
  const from: IUniform<Vector3> = { value: new Vector3(0, 1, 0) }
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey()]
  material.defines = { ...material.defines, SHADE_STEPS: steps }
  material.customProgramCacheKey = () => `${key}-shaded`
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    Object.assign(shader.uniforms, { uCrowns, uCrownSpan, uShadeFrom: from })
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${HEAD}\nvoid main() {`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHT}`)
  }
  return {
    from,
    cast(geometry) {
      const { shelter } = geometry.userData as { shelter?: Shelter }
      if (!shelter) return
      uCrowns.value = pictureOf(geometry, shelter)
      uCrownSpan.value.set(shelter.span[0], shelter.span[1], 1 / shelter.span[2], 1 / shelter.span[3])
    },
  }
}
