import type { Credit } from '../maps/catalogue'

/** Where the archive with the OpenStreetMap extract can be had: its address in world.lock.json, once it has one. */
export const EXTRACT: string | null = null

export const NO_BACKING = 'None of these organisations has approved or sponsors this game.'

export interface Piece { text: string; href?: string }

/** What in a credit's own words leads somewhere, and to which of its two addresses. The first that fits is taken. */
const LINKS: [string, 'address' | 'terms'][] = [
  ['EOxCloudless', 'address'], ['OpenStreetMap', 'address'],
  ['CC BY 4.0', 'terms'], ['Open Database License (ODbL)', 'terms'], ['Open Government Licence v3.0', 'terms'],
]

/** A credit's words exactly as its owners ask for them, in pieces, some of which are links. */
export function wordsOf(credit: Credit): Piece[] {
  let pieces: Piece[] = [{ text: credit.wording }]
  for (const [words, where] of LINKS) {
    const at = pieces.findIndex(({ text, href }) => !href && text.includes(words))
    if (at < 0) continue
    const { text } = pieces[at]
    const from = text.indexOf(words)
    const split = [{ text: text.slice(0, from) }, { text: words, href: credit[where] }, { text: text.slice(from + words.length) }]
    pieces = [...pieces.slice(0, at), ...split.filter((piece) => piece.text), ...pieces.slice(at + 1)]
  }
  return pieces
}

/** The source and its licence, where the words themselves do not lead there. */
export function linksBeside(credit: Credit): Required<Piece>[] {
  const there = new Set(wordsOf(credit).map(({ href }) => href))
  return [{ text: credit.title, href: credit.address }, { text: credit.licence, href: credit.terms }].filter(({ href }) => !there.has(href))
}
