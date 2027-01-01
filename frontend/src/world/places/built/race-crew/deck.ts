import { Matrix4 } from 'three'
import { deckAt, FLOOR } from './hull'
import { BRONZE, STEEL, TEAK } from './measures'
import type { Solid } from '../../kit/building/Solid'

// Winches, the wheel, the pedestal where two people wind, hatches and tracks: all that stands on her deck, which is not much.

function winch(s: Solid, x: number, z: number, sides: number) {
  const y = deckAt(x, z)
  s.lathe('metal', [x, z], [[0.24, y - 0.02], [0.23, y + 0.06], [0.14, y + 0.1], [0.13, y + 0.22], [0.19, y + 0.27], [0.19, y + 0.32], [0, y + 0.32]], STEEL, sides)
  s.lathe('metal', [x, z], [[0.14, y + 0.11], [0.165, y + 0.13], [0.165, y + 0.2], [0.135, y + 0.21]], '#d8d2c2', sides) // turns of rope
}

export function deck(s: Solid, boat: Matrix4, whole: boolean, fine: boolean) {
  s.place = boat
  const round = fine ? 14 : 7
  // the wheel, on the windward side of its post
  const [x, y, z] = [3.45, 1.72, 0.42]
  const rim = (r: number, steps: number) => Array.from({ length: steps + 1 }, (_, i) => [x, y + Math.cos(i / steps * 6.2832) * r, z + Math.sin(i / steps * 6.2832) * r] as const)
  s.pipe('metal', rim(0.62, fine ? 28 : 14), 0.024, BRONZE, 5)
  for (let i = 0; i < 6; i++) s.pipe('metal', [[x, y, z], [x, y + Math.cos(i * 1.0472) * 0.62, z + Math.sin(i * 1.0472) * 0.62]], 0.013, STEEL, 4)
  s.box('metal', [x + 0.05, FLOOR, z - 0.1], [x + 0.3, y + 0.1, z + 0.1], '#e6e3da')
  s.lathe('metal', [x + 0.17, z], [[0.12, y + 0.1], [0.13, y + 0.16], [0.08, y + 0.25], [0, y + 0.27]], BRONZE, round)
  // the pedestal, with a handle on each side
  s.lathe('metal', [7.65, 0.1], [[0.2, FLOOR], [0.13, FLOOR + 0.1], [0.1, FLOOR + 0.8], [0.14, FLOOR + 0.95], [0, FLOOR + 0.99]], '#e6e3da', round)
  s.pipe('metal', [[7.65, FLOOR + 0.9, -0.14], [7.65, FLOOR + 0.9, 0.34]], 0.035, STEEL, 6)
  for (const [side, up] of [[-1, 1], [1, -1]] as const) for (const way of [1, -1]) {
    const [hub, hand] = [[7.65, FLOOR + 0.9, 0.1 + side * 0.24], [7.65 + way * 0.03, FLOOR + 0.9 + up * 0.16 * way, 0.1 + side * 0.24]] as const
    s.pipe('metal', [hub, hand], 0.022, STEEL, 5)
    s.pipe('metal', [hand, [hand[0], hand[1], hand[2] + side * 0.17]], 0.028, '#3a342c', 5)
  }
  for (const side of [1, -1]) {
    winch(s, 5, side * 1.3, round)
    winch(s, 6.4, side * 1.45, round)
    if (whole) winch(s, 10.4, side * 0.75, round)
    if (whole) s.box('metal', [6.6, deckAt(8, 1.55) - 0.01, side * 1.58 - 0.025], [12.4, deckAt(8, 1.55) + 0.035, side * 1.58 + 0.025], STEEL, 'b') // the track of the headsail's sheet
  }
  const high = deckAt(13.7, 0)
  s.box('wood', [13.2, high - 0.03, -0.45], [14.3, high + 0.14, 0.45], TEAK, 'b')
  s.box('metal', [13.32, high + 0.14, -0.33], [14.18, high + 0.16, 0.33], '#5c6a70', 'b')
  s.box('metal', [4.3, deckAt(4.4, 0) - 0.02, -1.1], [4.5, deckAt(4.4, 0) + 0.06, 1.1], STEEL, 'b') // the track of the mainsail's
  s.lathe('metal', [11.2, 0], [[0.3, deckAt(11.2, 0) - 0.02], [0.28, deckAt(11.2, 0) + 0.06], [0.2, deckAt(11.2, 0) + 0.1]], BRONZE, round)
  if (!whole) return
  // a sail in its bag on the foredeck, and ropes in coils
  s.pipe('crew', [[14.9, deckAt(15, 0) + 0.17, 0.5], [15.5, deckAt(15.5, 0) + 0.2, 0.42], [16.1, deckAt(16, 0) + 0.15, 0.3]].map(([a, b, c]) => [a, b, c] as const).slice(0, 2), [0.16, 0.13], '#d8d2c2', 8)
  for (const [u, v] of [[9.5, 0.9], [9.6, -0.5], [4.6, 0.95]]) for (let i = 0; i < 3; i++) {
    const r = 0.17 - i * 0.03
    s.pipe('crew', Array.from({ length: 13 }, (_, k) => [u + Math.cos(k / 12 * 6.2832) * r, deckAt(u, v) + 0.02 + i * 0.03, v + Math.sin(k / 12 * 6.2832) * r] as const), 0.02, ['#d8d2c2', '#8f3a3e', '#d8d2c2'][i], 4)
  }
}
