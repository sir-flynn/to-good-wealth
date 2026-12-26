import { Matrix4, TorusGeometry, Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import { gilt } from './gilt'

const velvet = finish('#6a3550', 0.95)
const robe = finish('#8a3c4c', 0.95)

/** A chain of flat links hung over the cushion and down the front, ending in the badge of office. */
function chain(s: Sculptor, at: Vector3, high: boolean): void {
  const links = high ? 26 : 16
  for (let i = 0; i < links; i++) {
    const t = (i / (links - 1)) * 2 - 1
    const x = Math.sin(t * Math.PI * 0.62) * 0.105
    const z = 0.075 - (1 - Math.abs(t)) * 0.02 - t * t * 0.15
    const y = 0.006 + 0.004 * (i % 2)
    const link = new Matrix4().makeRotationX(-Math.PI / 2)
    link.premultiply(new Matrix4().makeRotationY(i % 2 ? 0.5 : -0.4)).setPosition(at.x + x, at.y + y, at.z + z)
    s.add(new TorusGeometry(0.013, 0.0045, high ? 5 : 3, high ? 8 : 5), gilt, link)
  }
  const badge = at.clone().add(new Vector3(0, 0.004, 0.092))
  turned(s, [[0.034, 0], [0.034, 0.01], [0.022, 0.014], [0.001, 0.016]], badge, high ? 12 : 8, gilt)
  turned(s, [[0.014, 0.014], [0.012, 0.02], [0.001, 0.021]], badge, 8, robe)
}

/** The table on the square: the chain on its cushion, a ballot box, and a chair with the mayor's robe across it. */
export function mayorsTable(s: Sculptor, at: Vector3, high: boolean): void {
  const local = new Matrix4().setPosition(at)
  const put = placer(s, high ? 0.004 : 0, local)
  put([-0.34, 0.34], [0.004, 0.035], [-0.3, 0.2], P.timberDeck)
  put([-0.27, 0.27], [0.035, 0.18], [-0.1, 0.12], velvet)
  put([-0.285, 0.285], [0.18, 0.192], [-0.115, 0.135], P.linen)
  put([-0.13, 0.13], [0.192, 0.225], [-0.1, 0.11], velvet, { bevel: 0.012 })
  chain(s, at.clone().add(new Vector3(0, 0.226, 0)), high)

  put([0.17, 0.255], [0.192, 0.27], [-0.06, 0.04], P.timberDark)
  put([0.165, 0.26], [0.27, 0.278], [-0.065, 0.045], P.teak)
  put([0.195, 0.23], [0.278, 0.281], [-0.015, -0.007], P.bronze, { bevel: 0 })
  put([0.195, 0.23], [0.276, 0.31], [-0.012, -0.0095], P.linen, { bevel: 0 })

  put([-0.075, 0.075], [0.1, 0.115], [-0.27, -0.15], P.timberDark)
  put([-0.075, 0.075], [0.115, 0.34], [-0.285, -0.27], P.timberDark)
  for (const x of [-0.07, 0.056]) for (const z of [-0.28, -0.164]) put([x, x + 0.014], [0.03, 0.1], [z, z + 0.014], P.timberDark)
  put([-0.06, 0.06], [0.115, 0.128], [-0.262, -0.152], robe)
  put([-0.082, 0.0], [0.17, 0.35], [-0.291, -0.262], robe, { bevel: 0.01 })
  put([-0.084, 0.002], [0.33, 0.353], [-0.296, -0.257], P.linen, { bevel: 0.008 })
}

/** A cast street lamp, tall enough to tie the bunting to. */
export function lampPost(s: Sculptor, at: Vector3, high: boolean): void {
  const sides = high ? 10 : 6
  turned(s, [[0.04, 0], [0.04, 0.03], [0.02, 0.06], [0.012, 0.12], [0.009, 0.68], [0.016, 0.7]], at, sides, P.bronze)
  turned(s, [[0.016, 0.7], [0.034, 0.79]], at, 6, P.bulb)
  turned(s, [[0.044, 0.79], [0.03, 0.82], [0.006, 0.84], [0.002, 0.87]], at, 6, P.bronze)
}
