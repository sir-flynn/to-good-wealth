import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { holdBack } from './Movement'
import { endAll, putAll } from './play'

/** A figure with as much of an element as is asked for, whose words only whoever draws it may change. */
function element(words: string) {
  const written: string[] = []
  const inside = new Set<unknown>()
  return {
    written, inside, style: {} as Record<string, string>, seen: 1,
    get textContent() { return words },
    set textContent(next: string) { written.push(next) },
    firstChild: { get nodeValue() { return words }, set nodeValue(next: string) { written.push(next) } },
    parentElement: { append: (copy: unknown) => inside.add(copy) },
    contains: () => false,
    remove() { this.parentElement = null as never },
    animate([{ opacity }]: { opacity: number }[]) {
      this.seen = opacity
      return { cancel: () => { this.seen = 1 }, pause() {} }
    },
  }
}
beforeEach(() => { vi.stubGlobal('document', { hidden: false }) })
afterEach(() => { endAll(); vi.unstubAllGlobals() })

it('lays the old figure over the new one, and never writes into what somebody else draws', () => {
  const [figure, copy] = [element('£1,200'), element('£900')]
  holdBack(figure as never, { copy: copy as never, left: 12, top: 34 }, 300)
  putAll()
  expect([...figure.inside]).toEqual([copy])
  expect(copy.style).toMatchObject({ position: 'absolute', left: '12px', top: '34px' })
  expect([figure.seen, copy.seen]).toEqual([0, 1])
  endAll() // as the next change or any press does
  expect([figure.seen, figure.written, copy.parentElement]).toEqual([1, [], null])
})

it('leaves a figure that says the same alone', () => {
  const figure = element('£900')
  holdBack(figure as never, { copy: element('£900') as never, left: 0, top: 0 }, 0)
  putAll()
  expect([figure.seen, figure.inside.size]).toEqual([1, 0])
})
