import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { gameLink, onPrivacyPage, privacyLink } from './address'
import { PrivacyPage } from './PrivacyPage'

const visit = (pathname: string, search = '') => vi.stubGlobal('location', { pathname, search })
afterEach(() => vi.unstubAllGlobals())

it.each([['/privacy', true], ['/privacy/', true], ['/', false], ['/privacy-policy', false]])('knows whether %s is the privacy page', (path, expected) => {
  visit(path)
  expect(onPrivacyPage()).toBe(expected)
})

it('keeps an invitation on the way there and back', () => {
  for (const [path, search] of [['/play/K7QMR'], ['/', '?room=K7QMR']] as const) {
    visit(path, search)
    expect(privacyLink()).toBe('/privacy?room=K7QMR')
  }
  visit('/privacy', '?room=K7QMR')
  expect(gameLink()).toBe('/play/K7QMR')
  expect(renderToStaticMarkup(<PrivacyPage />)).toContain('href="/play/K7QMR"')
})

it('owns up to what the server counts', () => {
  visit('/privacy')
  const page = renderToStaticMarkup(<PrivacyPage />).replace(/\s+/g, ' ')
  expect(page).not.toContain('no analytics')
  expect(page).toContain('We count a few things about how games go')
  expect(page).toContain('The counts are only numbers')
})

it('leads home without an invitation', () => {
  visit('/')
  expect(privacyLink()).toBe('/privacy')
  visit('/privacy')
  expect(gameLink()).toBe('/')
})

it('says that the browser remembers the tips', () => {
  visit('/privacy')
  expect(renderToStaticMarkup(<PrivacyPage />)).toContain('which tips for a first game you have been shown')
})
