import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { FirstPage } from './FirstPage'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
  Object.assign(globalThis, { location: { pathname: '/', search: '', href: 'http://localhost/' } })
})

const page = () => renderToStaticMarkup(<FirstPage corner={null} credits={<button type="button">Map credits</button>} />)

it('has the rules beside the introduction, on the paper', () => {
  const paper = page().match(/<main.*<\/main>/s)![0]
  expect(paper).toContain('Watch the introduction')
  expect(paper).toContain('How to play')
})

it('keeps privacy, licences and map credits one press away, and nothing else among them', () => {
  const small = page().match(/<footer.*<\/footer>/s)![0].replace(/<[^>]+>/g, '|').split('|').filter(Boolean)
  expect(small).toEqual(['Privacy', 'Licences', 'Map credits'])
})

it('still says that it is free', () => expect(page()).toContain('Free to play.'))
