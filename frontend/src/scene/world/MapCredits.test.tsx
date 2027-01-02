import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Catalogue } from '../../world/maps/catalogue'
import lock from '../../../world/world.lock.json'
import { MapCredits } from './MapCredits'
import { MapCreditsButton } from './MapCreditsButton'
import { HOMES_INVENTED, NONE_CONNECTED } from './words'

const from = { maps: [], sites: [], credits: lock.sources } as unknown as Catalogue

it('names every source in its own words, with ways to it and to its licence', () => {
  const page = renderToStaticMarkup(<MapCredits onClose={() => {}} from={from} />)
  expect(page).toContain(NONE_CONNECTED)
  expect(page).toContain(HOMES_INVENTED) // somebody may fly to one without having seen the list, where it is said too
  for (const { address, terms } of Object.values(from.credits)) for (const href of [address, terms]) expect(page).toContain(`href="${href.replaceAll('&', '&amp;')}"`)
  expect(page).toMatch(/<a href="https:\/\/www\.openstreetmap\.org\/copyright"[^>]*>OpenStreetMap<\/a>/)
})

it('is offered in a build with maps, and only there', () => {
  expect(renderToStaticMarkup(<MapCreditsButton there />)).toContain('Maps © OpenStreetMap, EOX and others')
  expect(renderToStaticMarkup(<MapCreditsButton there={false} />)).toBe('')
})
