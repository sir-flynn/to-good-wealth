import { type DirectionalLight, type DepthTexture, Matrix4 } from 'three'

/** The key light's shadow, for the haze to be lit through. Written once a frame by the light itself. */
export const sunShadow = {
  map: { value: null as DepthTexture | null },
  matrix: { value: new Matrix4() },
}

export function shareShadow({ shadow }: DirectionalLight): void {
  sunShadow.map.value = shadow.map?.depthTexture ?? null
  sunShadow.matrix.value = shadow.matrix
}
