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
  visit('/', '?room=K7QMR')
  expect(privacyLink()).toBe('/privacy?room=K7QMR')
  visit('/privacy', '?room=K7QMR')
  expect(gameLink()).toBe('/?room=K7QMR')
  expect(renderToStaticMarkup(<PrivacyPage />)).toContain('href="/?room=K7QMR"')
})
