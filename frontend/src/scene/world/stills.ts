/** A picture of a place, for somebody for whom nothing is to move or be fetched in any amount. */
export interface Still { id: string; name: string; where: string; told: string; address: string }

const pictures = import.meta.glob<string>('./stills/*.webp', { query: '?url', import: 'default', eager: true })

const WORDS: Omit<Still, 'address'>[] = [
  {
    id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland',
    told: 'The hotel is modelled from photographs, maps and surveys. The land round it in this picture is invented.',
  },
]

/** Those that can be shown. Each was drawn by the game itself, from the invented land, so that no map is in it. */
export const STILLS: Still[] = WORDS.flatMap(words => {
  const address = pictures[`./stills/${words.id}.webp`]
  return address ? [{ ...words, address }] : []
})
