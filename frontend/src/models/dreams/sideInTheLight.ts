import type { MeshStandardMaterial } from 'three'

/** What shade.ts asks for every dot of a model that finds its own shade. */
const ASKED = 'sunReaches(vLocal, vLocalNormal * faceDirection)'

// In the units of the model: below the edge of her deck, facing outward, and far enough from her middle line, or forward, where she grows narrow.
const HER_SIDE = /* glsl */ `
bool onHerSide(vec3 at, vec3 face) {
  return at.y < 1.09 && face.z * at.z > 0. && abs(face.z) > .35 && (abs(at.z) > .5 || (at.x > 1.5 && at.y < .97) || at.x > 4.95);
}
`

/**
 * A model beyond the reach of the shadow map finds its shade in a picture of its heights, in which whatever overhangs is solid down to the water.
 * Aqualot's side leans out as it rises, all the more at the bow, and would so lie in the shade of its own edge, in hard steps. Nothing
 * stands before it, so it asks for no shade. Give it to `Sculpted` as it is, or the material is made again each time.
 */
export function sideInTheLight(material: MeshStandardMaterial): void {
  if (!material.defines?.SHADE_STEPS) return // she finds no shade on this level
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey()]
  material.customProgramCacheKey = () => `${key}-her-side`
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.fragmentShader = shader.fragmentShader
      .replace(ASKED, `(onHerSide(vLocal, vLocalNormal * faceDirection) ? 1. : ${ASKED})`)
      .replace('void main() {', `${HER_SIDE}\nvoid main() {`)
  }
}
