import type { MeshStandardMaterial } from 'three'
import type { EnvironmentMoment } from '../../environment/clock'

/** Any more and the relief of the stone turns to glare on a phone, which looks steeply down, and the icons are lost in it. */
const SHINE = 0.2
const DARKEN = 0.24

export const wetnessOf = ({ weather, intensity }: EnvironmentMoment) => (weather === 'rain' || weather === 'storm' ? intensity : 0)

/** Rain darkens stone and timber and gives them a sheen; both dry as the shower passes. */
export function soaking(materials: MeshStandardMaterial[]): (wet: number) => void {
  const dry = materials.map(({ color, roughness }) => ({ color: color.clone(), roughness }))
  return wet => materials.forEach((material, i) => {
    material.roughness = dry[i].roughness * (1 - SHINE * wet)
    material.color.copy(dry[i].color).multiplyScalar(1 - DARKEN * wet)
  })
}
