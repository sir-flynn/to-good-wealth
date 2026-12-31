import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import lock from '../../../world/world.lock.json'
import type { Credit } from '../maps/catalogue'
import { Credits } from './Credits'
import { linksBeside, wordsOf } from './words'

const sources: Record<string, Credit> = lock.sources
const all = Object.entries(sources)
const show = (credits: Credit[], extracts: string[] = []) => renderToStaticMarkup(<Credits credits={credits} extracts={extracts} />).replaceAll('&#x27;', "'").replaceAll('&amp;', '&')
const words = (page: string) => page.replace(/<[^>]+>/g, '')
const link = (text: string, href: string) => `<a href="${href}" target="_blank" rel="noreferrer">${text}</a>`

it.each(all)('gives the words "%s" asks for as they are, and leads to it and to its licence once each', (_, credit) => {
  expect(wordsOf(credit).map(({ text }) => text).join('')).toBe(credit.wording)
  expect(words(show([credit]))).toContain(credit.wording)
  const links = [...wordsOf(credit), ...linksBeside(credit)].flatMap(({ href }) => href ?? [])
  expect(links.sort()).toEqual([credit.address, credit.terms].sort())
  for (const href of links) expect(href).toMatch(/^https:\/\//)
})

it('links the names that owners want linked, within their own words', () => {
  const page = show(all.map(([, credit]) => credit))
  expect(page).toContain(link('EOxCloudless', 'https://cloudless.eox.at'))
  expect(page).toContain(link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'))
  expect(page).toContain(link('OpenStreetMap', 'https://www.openstreetmap.org/copyright'))
  expect(page).toContain(link('Open Database License (ODbL)', 'https://opendatacommons.org/licenses/odbl/1-0/'))
  expect(page).toContain(link('Open Government Licence v3.0', 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'))
})

it('says that nobody named backs the game, and shows nothing when there is nobody to name', () => {
  expect(show([sources.openstreetmap])).toContain('None of these organisations has approved or sponsors this game.')
  expect(show([])).toBe('')
})

it('leads to the OpenStreetMap data only once it can be had, and to all of it when it is in several archives', () => {
  expect(show([sources.openstreetmap])).not.toContain('Download')
  expect(show([sources.openstreetmap], ['https://github.com/a'])).toContain(link('Download the OpenStreetMap data behind these maps', 'https://github.com/a'))
  const both = show([sources.openstreetmap], ['https://github.com/a', 'https://github.com/b'])
  expect(both).toContain(link('Download the OpenStreetMap data behind these maps, part 1 of 2', 'https://github.com/a'))
  expect(both).toContain(link('Download the OpenStreetMap data behind these maps, part 2 of 2', 'https://github.com/b'))
})
