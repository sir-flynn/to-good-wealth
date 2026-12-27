import { ShaderChunk } from 'three'

/** The brightest highlight a lamp may leave on anything polished. A lamp in the scene is a point, and a point's true reflection is a flare. */
const MOST = 0.9

ShaderChunk.lights_fragment_end += `
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_BASIC)
{
  vec3 glint = reflectedLight.directSpecular;
  reflectedLight.directSpecular = glint / (1. + max(glint.r, max(glint.g, glint.b)) / ${MOST});
}
#endif
`
