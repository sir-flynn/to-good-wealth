import { PlaneGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'
import { framed } from './make'
import { block, boxIn } from './town'

const RAD = Math.PI / 180
/** A spot so far off in a direction from true north. */
const away = (bearing: number, far: number): Spot => [Math.sin(bearing * RAD) * far, -Math.cos(bearing * RAD) * far]
/** Glass by neutral daylight, paler than it is, as two kilometres of evening air lie before it. */
const GLASSES = ['#8796a8', '#6f8094', '#a9b0b5', '#90a2ad', '#7b8292', '#b0a798', '#5f7186']

interface Tower { bearing: number; far: number; high: number; wide: number; deep?: number; top?: 'flat' | 'step' | 'wedge' | 'round' | 'pyramid'; colour?: string }

/** The glass towers of the docks in the south-east, those of the City in the west, and the flats of the ninth floor between. */
export function skyline(work: Work) {
  const { k, to, at } = work
  const random = chance(2160)
  k.group = 'own skyline'
  const ground = at(0, 0)
  const rise = ({ bearing, far, high, wide, deep = wide, top = 'flat', colour = GLASSES[Math.floor(random() * GLASSES.length)] }: Tower) => {
    const middle = away(bearing, far)
    const f = framed(middle, 8 + Math.round(random() * 2) * 4)
    const shoulder = top === 'flat' ? 1 : top === 'pyramid' ? 0.82 : 0.86
    const ring = boxIn(f, -wide / 2, -deep / 2, wide / 2, deep / 2)
    const from = random() * 900
    const side = (r: readonly Spot[], low: number, up: number, tone = colour) => r.forEach((a, i) => {
      const W = wall(a, r[(i + 1) % r.length])
      k.quad('tower', W.at(W.length, low), W.at(0, low), W.at(0, up), W.at(W.length, up), tone, [[from + W.length, low - ground], [from, low - ground], [from, up - ground], [from + W.length, up - ground]])
    })
    const y = ground + high * shoulder
    side(ring, ground - 3, y)
    k.cap('tower', ring, y, '#8f959b')
    const p = (x: number, up: number, z: number): Point => [f(x, z)[0], up, f(x, z)[1]]
    const [w, d] = [wide / 2, deep / 2]
    if (top === 'pyramid') { // a slope all round, pale steel
      const inner = boxIn(f, -w * 0.96, -d * 0.96, w * 0.96, d * 0.96)
      inner.forEach(([u, v], i) => {
        const [a, b] = inner[(i + 1) % 4]
        k.tri('tower', [a, y, b], [u, y, v], [middle[0], ground + high, middle[1]], '#c9ced2')
      })
    } else if (top === 'step') {
      const inner = boxIn(f, -w * 0.62, -d * 0.7, w * 0.7, d * 0.62)
      side(inner, y, ground + high)
      k.cap('tower', inner, ground + high, '#8f959b')
    } else if (top === 'wedge') {
      const t = ground + high
      k.quad('tower', p(-w, y, d), p(w, y, d), p(w, t, -d * 0.2), p(-w, t, -d * 0.2), colour)
      k.quad('tower', p(w, y, -d), p(-w, y, -d), p(-w, t, -d * 0.2), p(w, t, -d * 0.2), colour)
      k.tri('tower', p(w, y, d), p(w, y, -d), p(w, t, -d * 0.2), colour)
      k.tri('tower', p(-w, y, -d), p(-w, y, d), p(-w, t, -d * 0.2), colour)
    } else if (top === 'round') {
      const N = 6
      for (let i = 0; i < N; i++) {
        const [a, b] = [i, i + 1].map((n) => ({ x: -w + n * wide / N, up: y + Math.sin(n / N * Math.PI) * high * 0.14 }))
        k.quad('tower', p(a.x, a.up, d), p(b.x, b.up, d), p(b.x, b.up, -d), p(a.x, a.up, -d), '#a9b2b8')
        k.quad('tower', p(a.x, y, d), p(b.x, y, d), p(b.x, b.up, d), p(a.x, a.up, d), colour)
        k.quad('tower', p(b.x, y, -d), p(a.x, y, -d), p(a.x, a.up, -d), p(b.x, b.up, -d), colour)
      }
    }
    return middle
  }

  // the docks: the tallest with its pyramid, and fifteen more, close as a comb
  const [mu, mv] = rise({ bearing: 130, far: 2160, high: 235, wide: 60, top: 'pyramid', colour: '#a9b0b4' })
  const comb: [bearing: number, far: number, high: number, wide: number, top: Tower['top']][] = [
    [124.2, 2040, 152, 44, 'step'], [125.6, 2250, 205, 40, 'flat'], [126.7, 2100, 168, 46, 'round'], [127.8, 2290, 226, 42, 'wedge'], [128.5, 2120, 200, 50, 'flat'], [131.5, 2140, 200, 52, 'flat'], [132.7, 2270, 218, 38, 'step'], [133.5, 2080, 156, 50, 'flat'],
    [134.9, 2240, 230, 36, 'flat'], [136.1, 2170, 190, 44, 'wedge'], [137.4, 2350, 215, 40, 'round'], [138.8, 2120, 160, 48, 'step'], [140.6, 2300, 222, 34, 'flat'], [143, 2200, 165, 42, 'flat'], [146.4, 2280, 188, 36, 'step'],
  ]
  for (const [bearing, far, high, wide, top] of comb) rise({ bearing, far, high, wide, top })
  for (let i = 0; i < 22; i++) rise({ bearing: 122.5 + i * 1.2 + random(), far: 1750 + random() * 330, high: 34 + random() * 62, wide: 34 + random() * 40, deep: 24 })
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), [{ at: [mu, ground + 237, mv], size: 17 }], { name: 'own tip of the tower', frame: 'building', finish: 'bulb' })

  // the City in the west, and the splinter of glass beyond the river
  const city: [number, number, number, number, Tower['top']][] = [[263.2, 2700, 278, 56, 'step'], [261.8, 2640, 225, 48, 'wedge'], [264.9, 2760, 230, 44, 'flat'], [260.4, 2580, 160, 50, 'round'], [266.2, 2690, 204, 40, 'flat'], [262.4, 2520, 190, 42, 'flat'], [267.8, 2850, 183, 42, 'step'], [258.6, 2820, 165, 36, 'flat'], [270, 2760, 128, 60, 'flat']]
  for (const [bearing, far, high, wide, top] of city) rise({ bearing, far, high, wide, top })
  const gherkin = away(265.5, 2600)
  k.lathe('tower', ...gherkin, [[22, ground], [28, ground + 60], [27, ground + 100], [20, ground + 145], [9, ground + 172], [0, ground + 180]], '#8d9aa8', 10)
  const shard = away(244, 3300)
  k.lathe('tower', ...shard, [[34, ground], [3, ground + 300], [0, ground + 310]], '#b3bcc4', 4)

  ninthFloor(work)
}

/** Slabs of flats that look down on the farm. On the ninth floor of one of them somebody is home. */
function ninthFloor({ k, at, whole }: Work) {
  k.group = 'own tall flats'
  for (const [n, [bearing, far, high, turn]] of ([[182, 240, 53, 12], [83, 530, 62, 30], [125.6, 620, 58, 48], [350, 420, 47, 0]] as const).entries()) {
    const middle = away(bearing, far)
    const f = framed(middle, turn)
    const y = at(...middle)
    const ring = boxIn(f, -13, -6.5, 13, 6.5)
    const floors = Math.floor(high / 2.9)
    block(k, 'concrete', ring, y - 1, y + high, ['#b3aa9a', '#a39a8c', '#b8ad9b', '#a89c8a'][n], '#8a867e')
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % 4])
      const bays = i % 2 ? 2 : 5
      for (let floor = 0; floor < floors - 1; floor++) {
        const up = y + 1.2 + floor * 2.9
        if (whole || n === 0) k.face('painted', W, 0.3, W.length - 0.3, up - 0.55, up - 0.1, 0.5, '#d8d0c0')
        for (let b = 0; b < bays; b++) {
          const s = (b + 0.5) * W.length / bays
          const wide = W.length / bays * 0.33
          const on = floor === 8 ? b !== 1 : (floor * 7 + b * 5 + n * 3 + i) % 6 === 0
          if (!on && !whole && n) continue
          k.face(on ? 'lit' : 'plain', W, s - wide, s + wide, up, up + 1.5, 0.03, on ? '#e9b878' : '#3a4048')
        }
      }
    })
    block(k, 'concrete', boxIn(f, -4, -3, 3, 3), y + high, y + high + 3, '#9a9184')
  }
}
