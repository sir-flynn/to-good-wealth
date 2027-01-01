import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const tokens = read('../tokens.css')
const sheets = readdirSync(new URL('.', import.meta.url)).filter((name) => name.endsWith('.css'))
const BRAND = /var\(--(dusk|plum|mauve|plaster|lamplight)\)|#[0-9a-f]{3,8}\b/gi
/** Where the brand's own colour is meant, on paper too: the part of a bar that is somebody's. */
const MEANT: Record<string, string[]> = { 'ProgressBar.module.css': ['var(--lamplight)'] }

it.each(sheets)('%s names a colour by what it does, so that it can stand on paper', (name) => {
  expect(read(name).match(BRAND) ?? []).toEqual(MEANT[name] ?? [])
})

it('writes the standard button the same way', () => {
  const button = tokens.slice(tokens.indexOf('\n.button {'))
  expect(button.match(BRAND)).toEqual(['var(--lamplight)', 'var(--lamplight)', 'var(--dusk)']) // the solid one is lamplight with dusk words wherever it stands
})

/** What a block of tokens.css sets, by name. */
const block = (opening: string) => {
  const from = tokens.indexOf(opening)
  return Object.fromEntries([...tokens.slice(from, tokens.indexOf('\n}', from)).matchAll(/^ {2}--([\w-]+): ([^;]+);/gm)].map(([, name, value]) => [name, value]))
}
const all = block(':root {')
const dusk = block(":root,\n[data-on='dusk'] {")
const paper = block("[data-on='paper'] {")

const channel = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const light = (colour: string) => {
  const hex = colour.length === 4 ? colour.replace(/\w/g, '$&$&') : colour
  const [r, g, b] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const plain = (value: string, on = all): string => {
  const name = /^var\(--([\w-]+)\)$/.exec(value)?.[1]
  return name ? plain({ ...all, ...on }[name], on) : value
}
const contrast = (a: string, b: string, on = all) => {
  const [low, high] = [light(plain(a, on)), light(plain(b, on))].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

it('gives paper every colour that dusk has', () => {
  expect(Object.keys(paper)).toEqual(Object.keys(dusk))
})

it.each([['dusk', dusk], ['paper', paper]])('can be read on %s', (_, on) => {
  for (const words of ['words', 'soft', 'quiet', 'note']) for (const ground of ['ground', 'press']) expect(contrast(on[words], on[ground], on), `${words} on ${ground}`).toBeGreaterThan(4.5)
  for (const edge of ['button-line', 'focus', 'faint']) expect(contrast(on[edge], on.ground, on), edge).toBeGreaterThan(3)
  expect(contrast(on.lit, 'var(--dusk)', on), 'the solid button under a pointer').toBeGreaterThan(4.5)
})

it('can be read on a slip, on brass and on maroon', () => {
  for (const [words, ground] of [['ink', 'slip'], ['ink-quiet', 'slip'], ['ink', 'brass'], ['plaster', 'maroon'], ['plaster', 'table'], ['ink-strip', 'brass']]) expect(contrast(all[words], all[ground]), `${words} on ${ground}`).toBeGreaterThan(4.5)
})
