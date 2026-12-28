import type { Dream, DreamId } from '../../net/protocol'

/** Every dream, sorted by the kind of life it is. */
export const GROUPS: readonly { title: string; ids: readonly DreamId[] }[] = [
  { title: 'Homes and estates', ids: ['vegas-modest', 'starbonne', 'invisible-house', 'grandvenor-house', 'queensdown-house', 'equestrian-estate', 'finca-cortesin', 'lake-cabin'] },
  { title: 'On the sea', ids: ['aqualot', 'mediterranean-summer', 'race-crew', 'ocean-watch', 'island-escape'] },
  { title: 'Great adventures', ids: ['seven-wonders', 'ancient-cities', 'photo-safari', 'alpine-winter', 'fairway-tour', 'year-of-jets'] },
  { title: 'Big moments', ids: ['film-festival', 'top-table', 'town-hall', 'stadium-box'] },
  {
    title: 'Good works',
    ids: [
      'young-founders', 'founders-abroad', 'childrens-library', 'fund-the-cure', 'raise-the-roof', 'namesake-park', 'city-farm',
      'ancient-forest',
    ],
  },
]

/** A different dream, preferring one nobody has chosen. */
export function surprise(dreams: readonly Dream[], current: DreamId, chosen: readonly DreamId[]): DreamId {
  const rest = dreams.map((dream) => dream.id).filter((id) => id !== current)
  const free = rest.filter((id) => !chosen.includes(id))
  const pool = free.length ? free : rest
  return pool[Math.floor(Math.random() * pool.length)] ?? current
}
