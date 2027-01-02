import { Color } from 'three'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { type Cloth, horse, shadeOf } from './horse'
import { beside, climb, FROM, gallopAt, TO } from './path'

interface Ridden { coat: string; points: string; silks: string; cap: string }
const DARK = { coat: '#4a2c20', points: '#1d1414' }
const CHESTNUT = { coat: '#8f4a26', points: '#7c3f22' }
const GREY = { coat: '#b9b6b4', points: '#7f7c80' }
const BAY = { coat: '#6d3c24', points: '#1f1514' }
/** This morning's first lot, from the front. The grey is partly yours. */
const FIRST: readonly Ridden[] = [
  { ...DARK, silks: '#6b1f30', cap: '#e8dfc8' }, { ...CHESTNUT, silks: '#4a6685', cap: '#eceae4' }, { ...GREY, silks: '#55366f', cap: '#c9853c' }, { ...BAY, silks: '#4f6c3e', cap: '#e8dfc8' }, { ...DARK, silks: '#a4532e', cap: '#55366f' },
]
/** And those who come up after them by ones and twos, in everyday browns and greens, so that the gallop is never long without a horse. */
const LATER: readonly Ridden[] = [
  { ...BAY, silks: '#2c3f5c', cap: '#b43a34' }, { ...DARK, silks: '#7c7a6a', cap: '#22314a' }, { ...CHESTNUT, silks: '#35563f', cap: '#e8dfc8' }, { ...BAY, silks: '#8a6a2c', cap: '#2b2b30' }, { ...DARK, silks: '#39506e', cap: '#c9853c' },
]
/** Where the first of the string is when the clock stands still, and how far each keeps from the one before. */
const [HEAD, APART] = [5.6, 6.1]
/** How many come up after the string, where there is room for all. */
const SINGLES = 14
const CLOTHS = ['coat', 'points', 'silks', 'cap', 'rest'] as const

/** The string going up the gallop. On small screens it stands still in its stride, and on others it runs, with others after it. */
export function string({ to, detail, whole }: Work) {
  const fine = detail.mouldings || detail.shadows !== false
  const finish = whole ? 'halo' : 'runner'
  const long = TO - FROM
  const singles = detail.corners ? SINGLES : 8
  const gap = (long - FIRST.length * APART) / (singles + 1)
  const first = (detail.shadows ? FIRST : FIRST.slice(0, 4)).map((ridden, i) => ({ ridden, behind: i * APART + (i % 2) * 0.5, i }))
  const later = Array.from({ length: whole ? singles : 0 }, (_, i) => ({ ridden: LATER[i % LATER.length], behind: FIRST.length * APART + gap * (i + 0.72) - (i % 3 === 1 ? gap * 0.62 : 0), i }))
  const stands = [...first, ...later].map(({ ridden, behind, i }) => {
    const u = FROM + ((HEAD - behind - FROM) % long + long) % long
    const [, v] = beside(u, i % 2 ? 0.62 : -0.62)
    return { ridden, at: [u, climb(u), v + gallopAt(u) - beside(u, 0)[1]] as const }
  })
  const shapes = horse(fine)
  for (const cloth of CLOTHS) {
    to.crowd(to.shape(`horse ${cloth}`, () => shapes[cloth]), stands.map(({ ridden, at }) => ({ at, colour: new Color(cloth === 'rest' ? '#ffffff' : ridden[cloth as Exclude<Cloth, 'rest'>]) })), { name: `string ${cloth}`, frame: 'building', finish, receives: true })
  }
  to.crowd(to.shape('horse shade', shadeOf), stands.map(({ at }) => ({ at })), { name: 'string shade', frame: 'building', finish: whole ? 'lamplight' : 'stillShade' })
  if (!whole) return
  to.crowd(to.shape('thrown sand', () => puffs(detail.corners ? 30 : 16, detail.corners ? 3 : 0)), stands.map(({ at }) => ({ at })), { name: 'string sand', frame: 'building', finish: 'lampglass' })
}

/** Small squares that always face the lens, each with a number of its own; those over fifty are breath. */
function puffs(sand: number, breath: number) {
  const puff: number[] = []
  for (const own of [...Array.from({ length: sand }, (_, i) => i + 1), ...Array.from({ length: breath }, (_, i) => 51 + i)]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) puff.push(a, b, own)
  return shapeOf({ position: values(puff.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), puff: values(puff, 3) })
}
