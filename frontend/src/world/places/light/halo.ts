import { AdditiveBlending, DataTexture, LinearFilter, LinearMipmapLinearFilter, Sprite, SpriteMaterial } from 'three'

/**
 * The light that catches the camera. From afar a lit house is seen by the glow it throws on the dusk; close to, its own lamps take over.
 * These are the numbers of the approved mock-up. Nothing on any level of quality may change them.
 */
export const HALO = {
  /** Metres. It is this wide and high, about a point this far above the ground floor. */
  size: [420, 190], above: 12,
  /** How bright it is at most, and between which distances it comes. */
  most: 0.62, from: 450, over: 1500,
  colour: [255, 176, 92],
  /** How strong it is from its middle to its edge. */
  fall: [[0, 1], [0.12, 0.6], [0.35, 0.18], [0.7, 0.03], [1, 0]],
} as const
const DOTS = 128

/** How strongly it shines, 0 to 0.62, from so many metres away. */
export function haloAt(metres: number): number {
  const t = Math.min(1, Math.max(0, (metres - HALO.from) / HALO.over))
  return HALO.most * t * t * (3 - 2 * t)
}

/** How strong the picture of it is at a share of the way from its middle to its edge. */
export function haloFall(share: number): number {
  const { fall } = HALO
  const next = fall.findIndex(([at]) => at >= share)
  if (next < 0) return 0
  if (!next) return fall[0][1]
  const [[a, from], [b, to]] = [fall[next - 1], fall[next]]
  return from + (to - from) * (share - a) / (b - a)
}

function picture(): DataTexture {
  const dots = new Uint8Array(DOTS * DOTS * 4)
  for (let y = 0; y < DOTS; y++) for (let x = 0; x < DOTS; x++) {
    const share = Math.hypot(x + 0.5 - DOTS / 2, y + 0.5 - DOTS / 2) / (DOTS / 2)
    const at = (y * DOTS + x) * 4
    dots.set(HALO.colour, at)
    dots[at + 3] = Math.round(haloFall(share) * 255)
  }
  const texture = new DataTexture(dots, DOTS, DOTS)
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function createHalo() {
  const map = picture()
  const material = new SpriteMaterial({ map, blending: AdditiveBlending, depthTest: false, depthWrite: false, fog: false, transparent: true, opacity: 0 })
  const halo = new Sprite(material)
  halo.name = 'halo'
  halo.position.set(0, HALO.above, 0)
  halo.scale.set(...HALO.size, 1)
  halo.visible = false
  return {
    halo,
    /** `lit` when it is dusk at the place. */
    show(metres: number, lit: boolean) {
      material.opacity = haloAt(metres)
      halo.visible = lit && material.opacity > 0
    },
    dispose() {
      map.dispose()
      material.dispose()
    },
  }
}
