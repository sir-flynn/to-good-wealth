import { describe, expect, it } from 'vitest'
import { SPELL_MS, spellWeather, type Weather } from '../weather'
import { groundWaterAt } from './groundWater'

const SEED = 'LAKE'
const STEP = 100

const wet = (index: number) => ['rain', 'storm'].includes(spellWeather(index, SEED))
/** The first spell whose own weather, and that of the spells before and after it, is as asked. */
function findSpell(before: (index: number) => boolean, weather: Weather, next: (index: number) => boolean = () => true) {
  for (let i = 10; i < 200_000; i++) if (spellWeather(i, SEED) === weather && before(i - 1) && next(i + 1)) return i
  throw new Error('no such spell')
}
const dry = (index: number) => !wet(index)
const at = (spell: number, seconds: number) => groundWaterAt(spell * SPELL_MS + seconds * 1000, SEED)

describe('groundWaterAt', () => {
  it('is the same for everyone in a room, and dry until it rains', () => {
    const spell = findSpell((i) => dry(i), 'rain')
    expect(at(spell, 20)).toEqual(at(spell, 20))
    expect(at(spell, 0)).toEqual({ film: 0, depth: 0 })
  })

  it('wets surfaces within seconds and fills puddles over half a minute', () => {
    const spell = findSpell(dry, 'rain')
    expect(at(spell, 8).film).toBeGreaterThan(0.75)
    expect(at(spell, 8).depth).toBeLessThan(0.15)
    expect(at(spell, 30).depth).toBeGreaterThan(0.55)
    expect(at(spell, 30).depth).toBeLessThan(0.85)
  })

  it('fills faster in a storm', () => {
    expect(at(findSpell(dry, 'storm'), 24).depth).toBeGreaterThan(1.5 * at(findSpell(dry, 'rain'), 24).depth)
  })

  it('keeps filling through one wet spell after another', () => {
    const second = findSpell((i) => wet(i) && dry(i - 1), 'rain')
    expect(at(second, 0).depth).toBeGreaterThan(0.8)
    expect(at(second, 30).depth).toBe(1)
  })

  it('leaves puddles after the rain that outlast the wet, and is dry before the next spell', () => {
    const spell = findSpell((i) => wet(i) && dry(i - 1), 'clear')
    expect(at(spell, 10).depth).toBeGreaterThan(0.8 * at(spell, 0).depth)
    expect(at(spell, 30).depth).toBeGreaterThan(0.2)
    expect(at(spell, 30).film).toBe(0)
    expect(at(spell, 47)).toEqual({ film: 0, depth: 0 })
  })

  it('never jumps, and only rises in wet spells and falls in dry ones', () => {
    const wrong: string[] = [] // an expect for each of a million values would take most of a minute
    let a = groundWaterAt(0, SEED)
    for (let now = 0; now < SPELL_MS * 400; now += STEP) {
      const b = groundWaterAt(now + STEP, SEED)
      const direction = wet(Math.floor(now / SPELL_MS)) ? 1 : -1
      for (const name of ['film', 'depth'] as const) {
        const change = b[name] - a[name]
        const fine = Math.abs(change) < 0.09 && change * direction > -1e-6 && b[name] <= 1
        if (!fine) wrong.push(`${name} at ${now}: ${a[name]} to ${b[name]}`)
      }
      a = b
    }
    expect(wrong).toEqual([])
  }, 30_000)
})
