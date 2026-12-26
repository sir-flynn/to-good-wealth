/** What may play for each kind of moment. One is drawn at random each time a track is needed. */
const PLAYLISTS = {
  title: ['theme-main', 'theme-main-a', 'theme-main-b'],
  lobby: ['lobby', 'quiet'],
  'grind-day': ['grind-day', 'look-morning'],
  'grind-late': ['grind-late', 'look-dusk'],
  'good-life-day': ['good-life-day', 'look-morning'],
  'good-life-evening': ['good-life-evening', 'look-night'],
  'final-stretch': ['final-stretch'],
  victory: ['victory'],
  results: ['results'],
} as const satisfies Record<string, readonly string[]>

export type Playlist = keyof typeof PLAYLISTS
export const PLAYLIST_IDS = Object.keys(PLAYLISTS) as Playlist[]

export const tracksOf = (playlist: Playlist | null): readonly string[] => (playlist ? PLAYLISTS[playlist] : [])

/** Any of the tracks, avoiding the one heard last when there is a choice. */
export function draw(tracks: readonly string[], last: string | null, random: () => number = Math.random): string | null {
  const fresh = tracks.filter((id) => id !== last)
  const pool = fresh.length ? fresh : tracks
  return pool[Math.floor(random() * pool.length)] ?? null
}
