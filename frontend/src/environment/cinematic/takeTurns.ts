import type { Light, LightShadow } from 'three'

type Shaded = Light & { shadow: LightShadow }

/**
 * Redraws one shadow a frame rather than all of them, which halves the work. Shadows this soft never show that they are a
 * sixtieth of a second behind. A light that is out keeps the shadow it had.
 */
export function takeTurns(frame: number, lights: readonly (Shaded | null)[]): void {
  lights.forEach((light, i) => {
    if (!light) return
    light.shadow.autoUpdate = false
    if (light.intensity > 0 && (!light.shadow.map || frame % lights.length === i)) light.shadow.needsUpdate = true
  })
}
