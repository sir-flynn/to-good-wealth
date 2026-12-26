import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facing, placer } from '../../kit/placing/placer'
import { arch, oval, upright } from '../../kit/shapes/upright'
import { turned } from '../../kit/turned/smooth'
import { gilt } from './gilt'

const painted = finish('#e4d9e0', 0.6)
const lead = finish('#8d8098', 0.5)
const dial = finish('#3a3560', 0.5, { glow: 0.02 })
const louvre = finish('#54405f', 0.8)
const HALF = 0.15
const BOTTOM = 1.08
const TOP = 1.46
const DIAL_Y = 1.345

/** One gilt-figured dial, its hands at ten to six: early dusk. */
function clockFace(s: Sculptor, face: Matrix4, high: boolean): void {
  const at = face.clone().multiply(new Matrix4().makeTranslation(0, DIAL_Y, 0))
  const segments = high ? 24 : 12
  upright(s, oval(0, 0.112, 0.112, segments), 0, 0.008, gilt, at)
  upright(s, oval(0, 0.104, 0.104, segments), 0.008, 0.012, dial, at)
  const spoke = (turn: number, from: number, to: number, width: number, z: number) => {
    const matrix = at.clone().multiply(new Matrix4().makeRotationZ(-turn))
    box(s, [-width, width], [from, to], [z, z + 0.004], gilt, { matrix })
  }
  for (let hour = 0; hour < 12; hour++) spoke((hour / 12) * Math.PI * 2, 0.074, 0.096, hour % 3 ? 0.0035 : 0.006, 0.011)
  spoke((50 / 60) * Math.PI * 2, -0.015, 0.08, 0.0035, 0.018)
  spoke(((5 + 50 / 60) / 12) * Math.PI * 2, -0.012, 0.055, 0.0055, 0.015)
}

/** The square clock stage, the eight-sided bell-cote on top of it, and the gilt ball and fish that show the wind. */
export function clockTurret(s: Sculptor, at: Vector3, high: boolean): void {
  const local = new Matrix4().setPosition(at)
  const put = placer(s, high ? 0.005 : 0, local)
  put([-HALF, HALF], [BOTTOM, TOP], [-HALF, HALF], painted)
  put([-HALF - 0.02, HALF + 0.02], [TOP, TOP + 0.025], [-HALF - 0.02, HALF + 0.02], painted)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    clockFace(s, facing(at.x + Math.sin(angle) * HALF, at.z + Math.cos(angle) * HALF, angle), high)
  }

  const deck = TOP + 0.025
  const apothem = 0.118
  turned(s, [[0.115, deck], [0.115, deck + 0.17]], at, 8, louvre)
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * Math.PI) / 4
    const face = facing(at.x + Math.sin(angle) * apothem, at.z + Math.cos(angle) * apothem, angle)
    const side = placer(s, 0, face)
    const half = apothem * Math.tan(Math.PI / 8)
    for (const x of [-half, half]) side([x - 0.012, x + 0.012], [deck, deck + 0.17], [-0.012, 0.006], painted)
    side([-half, half], [deck, deck + 0.03], [-0.012, 0.004], painted)
    side([-half, half], [deck + 0.15, deck + 0.175], [-0.012, 0.006], painted)
    upright(s, arch(0, deck + 0.03, half * 1.5, 0.115, high ? 8 : 4), -0.01, -0.002, louvre, face)
    if (high) for (let k = 0; k < 4; k++) side([-half * 0.7, half * 0.7], [deck + 0.042 + k * 0.022, deck + 0.05 + k * 0.022], [-0.004, 0.003], painted)
  }
  const dome = deck + 0.175
  const curve = high ? 6 : 3
  const bowl = Array.from({ length: curve + 1 }, (_, i) => {
    const a = (i / curve) * (Math.PI / 2)
    return [Math.cos(a) * 0.14 + 0.002, dome + 0.012 + Math.sin(a) * 0.1] as const
  })
  turned(s, [[0.155, dome], [0.155, dome + 0.012], ...bowl], at, high ? 16 : 8, lead)

  const spire = at.clone().setY(dome + 0.1)
  limb(s, spire, spire.clone().setY(1.95), 0.007, 0.004, 5, P.bronze)
  turned(s, [[0.004, 1.792], [0.02, 1.803], [0.026, 1.818], [0.02, 1.833], [0.004, 1.844]], at.clone().setY(0), high ? 10 : 6, gilt)
  const fish = local.clone().multiply(new Matrix4().makeRotationY(-0.5))
  upright(s, [[0.1, 1.915], [0.06, 1.938], [0, 1.942], [-0.06, 1.922], [-0.1, 1.945], [-0.088, 1.912], [-0.1, 1.88], [-0.06, 1.908], [0, 1.888], [0.06, 1.893]], -0.005, 0.005, gilt, fish)
  put([-0.05, 0.05], [1.862, 1.868], [-0.003, 0.003], P.bronze)
  put([-0.003, 0.003], [1.862, 1.868], [-0.05, 0.05], P.bronze)
}
