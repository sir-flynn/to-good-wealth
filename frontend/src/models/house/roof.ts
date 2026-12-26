import { Matrix4, Vector3 } from 'three'
import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import { rosette } from '../kit/plants/garden'
import type { Sculptor } from '../sculpt/Sculptor'
import { gravel, solarPanel } from './finishes'
import { boxes } from './kit'

const PANEL_TILT = 0.12

/** What a phone sees most of: ballast, a long skylight, solar panels, a plant screen and a dry garden on the wing. */
export function houseRoof(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.01 : 0)

  put([-5.95, 2.15], [2.675, 2.69], [-4.7, -0.92], P.terraceStone, { bevel: 0 })
  put([-4.6, 0.2], [2.68, 2.73], [-2.35, -2.0], P.bronze)
  put([-4.56, 0.16], [2.7, 2.74], [-2.31, -2.04], P.lampStrip, { bevel: 0 })
  put([0.7, 1.8], [2.68, 2.84], [-4.4, -3.3], P.timberDark)

  const columns = high ? 7 : 1
  const width = 4.9 / columns
  for (const z of [-3.05, -3.95]) {
    for (let i = 0; i < columns; i++) {
      const tilt = new Matrix4().makeRotationX(PANEL_TILT).setPosition(-5.3 + (i + 0.5) * width, 2.76, z)
      const half = width / 2 - 0.015
      put([-half, half], [-0.01, 0.01], [-0.36, 0.36], solarPanel, { matrix: tilt, bevel: 0 })
    }
  }

  put([2.85, 6.3], [1.535, 1.552], [-4.7, -1.45], gravel, { bevel: 0 })
  put([3.3, 4.5], [1.55, 1.6], [-4.1, -3.4], P.bronze)
  put([3.36, 4.44], [1.56, 1.606], [-4.04, -3.46], P.lampStrip, { bevel: 0 })
  const spikes = high ? 12 : 6
  for (const [x, z, size] of [[5.1, -2.2, 0.2], [5.55, -2.6, 0.26], [5.2, -3.1, 0.17], [5.85, -3.5, 0.22], [3.3, -2.1, 0.18], [3.75, -2.4, 0.14]]) {
    rosette(solid, new Vector3(x, 1.55, z), size, spikes)
  }
}
