import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { PrivacyPage } from '../privacy/PrivacyPage'
import { defaultChoices } from './defaults'
import { useSettings } from './store'
import { WorldChoice } from './WorldChoice'

const show = (patch: Partial<ReturnType<typeof defaultChoices>> = {}, there = true) => {
  const begun = useSettings.getInitialState()
  const before = { ...begun }
  Object.assign(begun, patch)
  try { return renderToStaticMarkup(<WorldChoice there={there} />) } finally { Object.assign(begun, before) }
}

it('has a switch for journeys that begin by themselves and one for every download, both on to begin with', () => {
  expect(defaultChoices(false)).toMatchObject({ journeys: true, world: true })
  expect(show().match(/role="switch"/g)).toHaveLength(2)
  expect(show().match(/checked=""/g)).toHaveLength(2)
  expect(show()).toContain('Maps © OpenStreetMap')
})

it('has no journeys to begin once nothing may be fetched', () => {
  const page = show({ world: false })
  expect(page).not.toContain('checked=""')
  expect(page.match(/disabled=""/g)).toHaveLength(1)
})

it('is not there at all in a build without maps', () => expect(show({}, false)).toBe(''))

it('is told of on the privacy page, since the browser keeps it', () => {
  vi.stubGlobal('location', { pathname: '/privacy', search: '' })
  const page = renderToStaticMarkup(<PrivacyPage />)
  vi.unstubAllGlobals()
  expect(page).toContain('whether the game may fly to real places by itself and fetch maps of them')
  expect(page.replace(/\s+/g, ' ')).toContain('the real places you have been flown to or shown a picture of, with that game’s code and the rounds it happened in')
})
