import type { Country } from './kind'

/** What of a country is drawn as a map would draw it, and so could be taken for what stands near somebody's home. */
const TRUE_LAND = ['houses', 'streets', 'areas', 'water', 'sea'] as const

/** What in a home's folder could tell where it is, in words. What it needs of water and trees goes under `invented`. */
export function mapLike(country: Country, files: readonly string[]): string[] {
  const text = files.join('\n')
  const found = (what: string, words: RegExp) => [...new Set([...text.matchAll(words)].map(([each]) => each))].map((each) => `it has ${what}: ${each.trim()}`)
  return [
    ...TRUE_LAND.filter((kind) => country[kind] !== undefined).map((kind) => `country.ts has ${kind}`),
    ...found('a latitude or a longitude', /\b(lat|lng|latitude|longitude)\b/gi), ...found('a number with four decimals or more', /\d*\.\d{4,}/g), ...found('degrees and minutes', /\d+ ?° ?\d+ ?['′]/g),
  ]
}
