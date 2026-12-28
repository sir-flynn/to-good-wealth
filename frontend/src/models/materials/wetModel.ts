import {
  type BufferGeometry, ClampToEdgeWrapping, DataTexture, FloatType, HalfFloatType, type IUniform, LinearFilter, type MeshStandardMaterial, RGFormat, Vector4,
} from 'three'
import { type Ground, wetten } from '../../environment/rainwater/wetten'
import { PATTERN } from '../sculpt/finish'
import type { Shelter } from '../sculpt/shelter'

const glsl = /* glsl */ `
uniform sampler2D uShelter;
uniform vec4 uShelterSpan;
uniform float uWaterScale;
const float CLEAR = .045; // a wall is asked about just outside itself, where its own roof does not cover it
WaterGround waterGround(vec3 place, vec3 face, float rise) {
  vec2 at = (place.xz + face.xz * CLEAR - uShelterSpan.xy) * uShelterSpan.zw;
  vec2 top = at == clamp(at, 0., 1.) ? textureLod(uShelter, at, 0.).rg : vec2(-100., 0.); // nothing stands beyond the model
  int kind = int(vSurface.w + .5);
  float open = 1. - smoothstep(.02, .06, top.r - place.y);
  float leaf = smoothstep(0., .015, vColor.g - max(vColor.r, vColor.b));
  bool pool = kind == ${PATTERN.water};
  if (kind == ${PATTERN.snow}) return WaterGround(open, 0., 0., .12, .22, 0., uWaterScale);
  float gap = .07; // small things have small hollows, which fill sooner
  if (kind == ${PATTERN.timber}) {
    // the boards the timber pattern draws, whose gaps hold the water
    float edge = abs(fract(place.z * uGrain * 7.) - .5);
    gap = smoothstep(.40, .46, edge) - .62;
  }
  float room = pool || kind == ${PATTERN.mirror} ? 0. : smoothstep(.5, .8, top.g) * (1. - leaf);
  return WaterGround(open, room, gap, pool ? 0. : mix(.52, .44, leaf), pool ? 0. : mix(.62, .32, leaf), 0., uWaterScale);
}
`

/** Rain on a pool, on top of its own ripples. */
const POOL = /* glsl */ `
#if WATER_GRADE > 0
if (pattern == ${PATTERN.water} && uRainwater.z > .01 && vWaterFace.y > .5) {
  vec2 poolRing = waterRings(vWaterPlace.xz * uWaterScale, max(waterPixel.x, waterPixel.y) * uWaterScale, uRainwater.z, uRainwater.w);
  normal = normalize(normal + mat3(viewMatrix) * vec3(poolRing.x, 0., poolRing.y) * .6);
  diffuseColor.rgb *= 1. + 1.4 * dot(poolRing, vec2(.6, -.8));
}
#endif
`

/** Open sky everywhere and no room for a puddle, for small things that have not been looked at from above. */
const NO_SHELTER = new DataTexture(new Float32Array([-100, 0]), 1, 1, RGFormat, FloatType)
NO_SHELTER.needsUpdate = true

const textures = new WeakMap<BufferGeometry, DataTexture>()

function shelterTexture(geometry: BufferGeometry): DataTexture {
  const { shelter } = geometry.userData as { shelter?: Shelter }
  if (!shelter) return NO_SHELTER
  let texture = textures.get(geometry)
  if (!texture) {
    texture = new DataTexture(shelter.values, shelter.columns, shelter.rows, RGFormat, HalfFloatType)
    texture.minFilter = texture.magFilter = LinearFilter
    texture.wrapS = texture.wrapT = ClampToEdgeWrapping
    texture.needsUpdate = true
    textures.set(geometry, texture)
    geometry.addEventListener('dispose', () => {
      texture?.dispose()
      textures.delete(geometry)
    })
  }
  return texture
}

/** Makes a model's one material take rain. Returns a way to say which model it is drawing. */
export function wetModel(material: MeshStandardMaterial, grain: number): (geometry: BufferGeometry) => void {
  const uShelter: IUniform<DataTexture> = { value: NO_SHELTER }
  const uShelterSpan: IUniform<Vector4> = { value: new Vector4(0, 0, 1, 1) }
  const ground: Ground = { name: 'model', glsl, after: POOL, uniforms: { uShelter, uShelterSpan, uWaterScale: { value: grain } } }
  wetten(material, ground)
  return (geometry) => {
    const { shelter } = geometry.userData as { shelter?: Shelter }
    uShelter.value = shelterTexture(geometry)
    if (shelter) uShelterSpan.value.set(shelter.span[0], shelter.span[1], 1 / shelter.span[2], 1 / shelter.span[3])
  }
}
