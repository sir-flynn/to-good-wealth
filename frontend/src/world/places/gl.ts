import { ACESFilmicToneMapping, DirectionalLight, PCFShadowMap, PerspectiveCamera, Scene, type ShadowMapType, type WebGLRenderer } from 'three'

/**
 * Lends the board's renderer to a place: its tone, its exposure and its own kind of shadow, whatever the board uses. Everything is put
 * back afterwards. No shadow is drawn meanwhile.
 */
export function asThePlaceDraws<T>(gl: WebGLRenderer, exposure: number, shadows: boolean, work: () => T): T {
  const { toneMapping, toneMappingExposure, shadowMap } = gl
  const { enabled, type, autoUpdate, needsUpdate } = shadowMap
  Object.assign(gl, { toneMapping: ACESFilmicToneMapping, toneMappingExposure: exposure })
  Object.assign(shadowMap, { enabled: shadows, type: PCFShadowMap, autoUpdate: false, needsUpdate: false })
  try {
    return work()
  } finally {
    Object.assign(gl, { toneMapping, toneMappingExposure })
    Object.assign(shadowMap, { enabled, type, autoUpdate, needsUpdate })
  }
}

const nothing = new Scene()
const nowhere = new PerspectiveCamera()

/**
 * three.js remembers the kind of shadow it drew last. When another kind is asked for, it throws away the shadows of the scene in hand
 * and makes all its materials anew. Told of the change over an empty scene, it has nothing to throw away.
 */
function changeOver({ shadowMap }: WebGLRenderer, type: ShadowMapType) {
  const still = new DirectionalLight()
  still.shadow.autoUpdate = false
  Object.assign(shadowMap, { type, needsUpdate: true })
  shadowMap.render([still], nothing, nowhere)
}

/** Draws a picture with its shadows, and leaves the board's own shadows alone. Only within `asThePlaceDraws`. */
export function withShadows(gl: WebGLRenderer, board: ShadowMapType, work: () => void) {
  changeOver(gl, PCFShadowMap)
  try {
    gl.shadowMap.needsUpdate = true
    work()
  } finally {
    changeOver(gl, board)
    gl.shadowMap.type = PCFShadowMap
  }
}
