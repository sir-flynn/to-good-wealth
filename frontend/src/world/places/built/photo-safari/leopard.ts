import { Matrix4, Vector3 } from 'three'
import type { Work } from '../kind'
import { Clay, type Coat, mixed, stand, type Station, type Tone, tone } from './Clay'
import { CAR, LAIR, THORN, TREE } from './measures'
import { boughAt } from './thorn'

const [GOLD, PALE, DARK] = ['#b8986a', '#e9e2d2', '#231813']
const [OPEN, WHOLE, FINE_SPOTS]: Coat[] = [[1, 1], [0, 1.05], [0, 2.1]]
/** Gold on the back, and cream below. */
const coat = (from = 0.2, to = 0.36): Tone => (_, round) => { const up = Math.min(round, 1 - round) * 2; return mixed(PALE, GOLD, (up - from) / (to - from)) }

/** The head, 24 cm from nape to nose, looking to +z: a broad skull, a short deep muzzle, small round ears set wide. */
function head(clay: Clay) {
  clay.coat = FINE_SPOTS
  clay.tube('leopard', [[0, -0.005, -0.1, 0.07, 0.075], [0, 0.02, -0.05, 0.094, 0.088], [0, 0.028, 0.01, 0.099, 0.086], [0, 0.014, 0.06, 0.078, 0.07], [0, -0.008, 0.1, 0.052, 0.05], [0, -0.02, 0.135, 0.043, 0.038], [0, -0.022, 0.15, 0.03, 0.026]],
    (along, round, { y }) => mixed(PALE, GOLD, along > 0.62 ? (y + 0.005) / 0.03 : (Math.min(round, 1 - round) * 2 - 0.22) / 0.2), 18, 18)
  clay.coat = [0, 9]
  const fur = (t: number) => mixed(PALE, GOLD, t).getStyle()
  for (const side of [-1, 1]) {
    clay.ball('plain', [0.02 * side, -0.026, 0.132], [0.026, 0.019, 0.022], fur(0.06), 14) // the pads that whiskers grow from
    clay.ball('plain', [0.041 * side, 0.03, 0.0935], [0.0185, 0.0125, 0.012], DARK, 12) // rims of the eyes, and the eyes
    clay.ball('gloss', [0.0415 * side, 0.0302, 0.0975], [0.0128, 0.0098, 0.0105], '#8f7a2c', 12)
    clay.ball('plain', [0.0425 * side, 0.0302, 0.106], [0.0046, 0.0052, 0.0032], '#080605', 8)
    clay.ball('plain', [0.0405 * side, 0.0425, 0.092], [0.021, 0.0062, 0.014], fur(0.75), 10) // the brow, and a pale mark under the eye
    clay.ball('plain', [0.041 * side, 0.0165, 0.1], [0.014, 0.0045, 0.008], PALE, 8)
    clay.tube('plain', [[0.027 * side, 0.024, 0.109, 0.0035], [0.022 * side, 0, 0.128, 0.0035], [0.03 * side, -0.014, 0.138, 0.002]], DARK, 5, 5) // the line from eye to mouth
    // ears: black behind with a white mark, pale within
    const turned = stand([0.074 * side, 0.094, -0.022], 0.5 * side, 1, -0.25, -0.35 * side)
    clay.within(turned, () => {
      clay.ball('plain', [0, 0, -0.005], [0.029, 0.029, 0.012], DARK, 12)
      clay.ball('plain', [0, 0.002, -0.0135], [0.015, 0.012, 0.005], PALE, 8)
      clay.ball('plain', [0, -0.002, 0.004], [0.021, 0.022, 0.0075], '#b08e68', 10)
    })
    if (clay.fine >= 1) for (const [rise, far] of [[0.3, 0.12], [0.05, 0.14], [-0.2, 0.13]]) clay.tube('plain', [[0.03 * side, -0.026, 0.138, 0.0011], [(0.03 + far * 0.6) * side, -0.02 + rise * 0.05, 0.14, 0.0009], [(0.03 + far) * side, -0.045 + rise * 0.1, 0.125, 0.0005]], '#f3ecdf', 4, 3)
  }
  clay.ball('plain', [0, -0.006, 0.151], [0.0165, 0.011, 0.01], '#5b2f2a', 10)
  clay.tube('plain', [[-0.032, -0.046, 0.118, 0.0028], [-0.012, -0.04, 0.146, 0.0028], [0, -0.03, 0.155, 0.0028], [0.012, -0.04, 0.146, 0.0028], [0.032, -0.046, 0.118, 0.0028]], DARK, 5, 10)
  clay.ball('plain', [0, -0.046, 0.117], [0.03, 0.017, 0.029], PALE, 10)
}

/** A leopard at ease along a bough whose top is y = 0, its chest at z = 0 and the tail behind. Its head looks where `look` turns it. */
export function leopard(clay: Clay, look: number, nod: number) {
  const gold = coat()
  clay.coat = OPEN
  // the trunk of its body: low hips, a slack belly pressed on the bough, and the shoulder blades that stand up when it lies
  clay.tube('leopard', [[0, 0.12, -0.83, 0.05, 0.05], [0, 0.155, -0.76, 0.112, 0.112], [0, 0.17, -0.62, 0.142, 0.142], [0.004, 0.145, -0.42, 0.132, 0.126], [0.004, 0.142, -0.2, 0.138, 0.132], [0, 0.17, 0, 0.142, 0.152], [0, 0.2, 0.12, 0.112, 0.128], [0, 0.245, 0.2, 0.088, 0.1]], gold, 26, 34)
  for (const side of [-1, 1]) clay.ball('leopard', [0.062 * side, 0.265, 0.02], [0.052, 0.062, 0.1], GOLD, 12)
  clay.coat = [0, 1.5]
  clay.tube('leopard', [[0, 0.2, 0.1, 0.1, 0.115], [0, 0.262, 0.19, 0.084, 0.094], [0, 0.32, 0.25, 0.078, 0.084], [0, 0.345, 0.27, 0.06, 0.06]], coat(0.25, 0.45), 18, 9)
  clay.within(stand([0, 0.37, 0.285], look, 1.06, nod), () => head(clay))
  const limb = (stations: Station[], paw: readonly [number, number, number], turn: number) => {
    clay.coat = WHOLE
    clay.tube('leopard', stations, (along, round) => mixed(GOLD, PALE, (round > 0.75 || round < 0.25 ? 0.35 : 0) + along * 0.25), 14, 16)
    clay.coat = [0, 2.2]
    clay.within(stand(paw, 0, 1, turn), () => {
      clay.ball('leopard', [0, 0, 0.018], [0.043, 0.03, 0.055], mixed(GOLD, PALE, 0.3).getStyle(), 12)
      for (const toe of [-0.027, -0.009, 0.009, 0.027]) clay.ball('plain', [toe, -0.006, 0.066 - Math.abs(toe) * 0.35], [0.0115, 0.016, 0.018], '#b79c74', 8)
    })
  }
  // one foreleg along the bough, the other hanging
  limb([[-0.085, 0.16, 0.03, 0.078, 0.094], [-0.1, 0.075, 0.13, 0.055, 0.06], [-0.07, 0.05, 0.28, 0.043], [-0.045, 0.045, 0.42, 0.036], [-0.04, 0.04, 0.47, 0.034]], [-0.04, 0.035, 0.49], 0)
  limb([[0.085, 0.17, 0.0, 0.08, 0.1], [0.16, 0.06, 0.06, 0.064, 0.072], [0.19, -0.1, 0.085, 0.046, 0.05], [0.184, -0.27, 0.06, 0.035], [0.182, -0.4, 0.07, 0.03]], [0.182, -0.43, 0.072], 1.1)
  // haunches, and the hind legs: one folded on the bough, one hanging
  clay.coat = OPEN
  for (const side of [-1, 1]) clay.tube('leopard', [[0.05 * side, 0.2, -0.72, 0.05, 0.07], [0.092 * side, 0.165, -0.64, 0.085, 0.12], [0.135 * side, 0.09, -0.52, 0.066, 0.094], [0.145 * side, 0.04, -0.46, 0.04, 0.05]], GOLD, 16, 12)
  limb([[-0.14, 0.06, -0.5, 0.05], [-0.15, 0.03, -0.62, 0.037], [-0.125, 0.015, -0.72, 0.03], [-0.115, 0.016, -0.68, 0.028]], [-0.115, 0.02, -0.6], 0)
  limb([[0.14, 0.07, -0.52, 0.066], [0.19, -0.05, -0.49, 0.052], [0.195, -0.17, -0.56, 0.034], [0.18, -0.34, -0.58, 0.027], [0.178, -0.41, -0.565, 0.027]], [0.178, -0.44, -0.56], 1.15)
  // the tail falls behind the bough and turns up at its end
  clay.coat = [0, 1.25]
  clay.tube('leopard', [[0, 0.13, -0.82, 0.036], [0.07, 0.11, -0.93, 0.031], [0.16, -0.05, -0.97, 0.028], [0.18, -0.3, -0.95, 0.027], [0.16, -0.55, -0.97, 0.026], [0.17, -0.74, -0.93, 0.026], [0.22, -0.83, -0.84, 0.025], [0.25, -0.8, -0.77, 0.017]],
    (along, round) => (along > 0.93 ? tone(DARK) : mixed(GOLD, PALE, along * 0.5 + (round < 0.25 || round > 0.75 ? 0.3 : 0))), 12, 30)
}

/** On its bough, its back to the evening and its eyes on the car. */
export function inTheTree({ to, at, whole, detail }: Work) {
  const clay = new Clay(whole ? (detail.corners ? 1.25 : 1) : detail.shadows ? 0.55 : 0.42)
  const { bough: { long } } = THORN
  const [a, b] = [boughAt(LAIR / long - 0.06), boughAt(LAIR / long + 0.06)]
  const lie = boughAt(LAIR / long)
  const way = Math.atan2(b[0] - a[0], b[2] - a[2])
  const y = at(...TREE)
  const pitch = -Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))
  // the friends at the back of the car, from where the leopard lies
  const sees = new Vector3(CAR.at[0] + 7.5 - TREE[0] - lie[0], -2.6, CAR.at[1] - TREE[1] - lie[2])
  const turn = Math.atan2(sees.x, sees.z) - way
  clay.within(new Matrix4().multiply(stand([TREE[0] + lie[0], y + lie[1] + 0.15, TREE[1] + lie[2]], way, 1.36, pitch)), () => leopard(clay, Math.atan2(Math.sin(turn), Math.cos(turn)), 0.1))
  clay.raise(to, 'own leopard')
}
