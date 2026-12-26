import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { leaf } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'

/** A tuft of grass or a fern: blades springing from one root and arching out. `droop` 0 stands up, 1 lies flat. */
export function tuft(s: Sculptor, root: Vector3, height: number, blades: number, droop: number, width: number, finish: Finish, random: Random): void {
  const turn = random() * Math.PI * 2
  for (let i = 0; i < blades; i++) {
    const a = turn + (i / blades) * Math.PI * 2 + random() * 0.5
    const lean = droop * (0.75 + 0.5 * random())
    const tip = new Vector3(Math.sin(a) * lean, 1.05 - lean * 0.8, Math.cos(a) * lean).multiplyScalar(height * (0.8 + 0.4 * random()))
    leaf(s, root, tip.add(root), width, finish)
  }
}
