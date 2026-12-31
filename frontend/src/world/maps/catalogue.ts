import files from 'virtual:world-files'
import type { Detail } from './pack'

export interface WorldFile {
  id: string
  /** Its name under assets/world/, which holds its hash, so it can be kept for ever. */
  file: string
  bytes: number
  lat: number
  lng: number
  /** Degrees its top is turned from true north. */
  turn: number
  /** Ids of the credits it calls for. */
  sources: string[]
  /** Where the OpenStreetMap data behind it can be had, from world.lock.json, once its archive is published. */
  extract?: string
}

export interface MapEntry extends WorldFile {
  detail: Detail
  /** 0 for the whole world, then 1 for the widest to 6 for the nearest. */
  level: number
  /** Metres from the middle to an edge. */
  half: number
  /** How steep a slope its picture of slopes can hold. */
  steep: number
}

export interface SiteEntry extends WorldFile {
  /** The maps the place lies in, the whole world first and then nearer. */
  maps: string[]
  /** Degrees from true north that somebody arriving looks towards, and metres across what they see. */
  look?: number
  width?: number
}

export interface Credit { title: string; licence: string; terms: string; address: string; wording: string }

export interface Catalogue { maps: MapEntry[]; sites: SiteEntry[]; credits: Record<string, Credit> }

export const catalogue: Catalogue = files

export interface PlaceFiles { site: SiteEntry; maps: MapEntry[] }

/** What a place needs at this detail, the whole world first. Null unless every file of it is there. */
export function filesFor(id: string, detail: Detail, { maps, sites } = catalogue): PlaceFiles | null {
  const site = sites.find((each) => each.id === id)
  const found = site?.maps.map((name) => maps.find((map) => map.id === name && map.detail === detail))
  return site && found?.length && found.every((map) => map !== undefined) ? { site, maps: found } : null
}

/** The places that can be visited at this detail. */
export const placesReady = (detail: Detail, from = catalogue) => from.sites.filter(({ id }) => filesFor(id, detail, from)).map(({ id }) => id)

/** The credits that some files call for, each once. */
export const creditsOf = (files: WorldFile[], { credits } = catalogue): Credit[] => [...new Set(files.flatMap(({ sources }) => sources))].map((id) => credits[id])

/** The credits to show while a place is seen, in the order of the zoom. */
export const creditsFor = ({ site, maps }: PlaceFiles, from = catalogue): Credit[] => creditsOf([...maps, site], from)

/** Where the OpenStreetMap data behind a place can be had, each address once. */
export const extractsFor = ({ site, maps }: PlaceFiles): string[] => [...new Set([...maps, site].flatMap(({ extract }) => extract ?? []))]
