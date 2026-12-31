import type { Catalogue, Credit, MapEntry, SiteEntry } from './catalogue'
import type { Detail } from './pack'

/** Two places near one another that share the world and the widest map, for the tests. */
const about = (id: string, sources: string[]) => ({ id, file: `${id}.bin`, bytes: 10, lat: 0, lng: 0, turn: 0, sources })
const map = (id: string, detail: Detail, level: number, sources = ['sky']): MapEntry =>
  ({ ...about(id, sources), file: `${id}-${detail}.bin`, detail, level, half: 1000, steep: 1 })
const site = (id: string, maps: string[], sources: string[]): SiteEntry => ({ ...about(id, sources), maps })
const credit = (name: string): Credit => ({ title: name, licence: 'open', terms: 'https://terms', address: 'https://home', wording: `by ${name}` })

export const emptyCatalogue: Catalogue = { maps: [], sites: [], credits: {} }

export const testCatalogue: Catalogue = {
  maps: (['fine', 'light'] as const).flatMap((detail) => [
    map('world', detail, 0), map('isle-1', detail, 1), map('isle-2', detail, 2, ['sky', 'land']), map('reef-2', detail, 2, ['sky', 'sea']),
  ]),
  sites: [site('isle', ['world', 'isle-1', 'isle-2'], ['land']), site('reef', ['world', 'isle-1', 'reef-2'], ['sea'])],
  credits: { sky: credit('sky'), land: credit('land'), sea: credit('sea') },
}
