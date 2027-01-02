import { expect, it } from 'vitest'

/** Every file of code there is. They are only listed here, and never loaded. */
const FILES = Object.keys(import.meta.glob('./**/*.{ts,tsx}'))

it('tells the files of a folder apart by more than capital letters and what they end in', () => {
  // an import leaves the ending out, and Windows and most Macs take capitals for small letters, so there the wrong one would be found
  expect(FILES.length).toBeGreaterThan(500)
  const nameOf = (path: string) => path.replace(/\.[^./]+$/, '').toLowerCase()
  const seen = new Map<string, string>()
  const alike = FILES.filter(path => seen.has(nameOf(path)) || !seen.set(nameOf(path), path))
  expect(alike).toEqual([])
})
