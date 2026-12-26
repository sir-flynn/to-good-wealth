import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { lumpyFoliage } from '../../kit/plants/lumpy'

/** One flat pad of an umbrella thorn. Its leaves lie almost level round the rim, shaded like the pad, so the edge is feathered and the top stays soft. */
export function leafPad(s: Sculptor, centre: Vector3, wide: number, deep: number, leaves: number, finish: Finish, random: Random): void {
  lumpyFoliage(s, centre, new Vector3(wide, deep, wide), false, 0, finish, random)
  for (let i = 0; i < leaves; i++) {
    const turn = ((i + random()) / leaves) * Math.PI * 2
    const out = new Vector3(Math.sin(turn), 0, Math.cos(turn))
    const root = centre.clone().addScaledVector(out, wide * (0.62 + 0.24 * random())).add(new Vector3(0, deep * (0.1 + 0.5 * random()), 0))
    const heading = new Vector3(random() - 0.5, (random() - 0.6) * 0.5, random() - 0.5).add(out).normalize()
    const side = new Vector3(heading.z, 0, -heading.x).setLength(wide * 0.055)
    const tip = root.clone().addScaledVector(heading, wide * (0.22 + 0.16 * random()))
    const belly = root.clone().lerp(tip, 0.45)
    const normal = out.multiplyScalar(0.45).add(new Vector3(0, 1, 0)).normalize()
    const [a, b, c, d] = [root, belly.clone().add(side), tip, belly.sub(side)].map((p) => s.vertex(p, normal, finish))
    s.quad(a, d, c, b)
  }
}
