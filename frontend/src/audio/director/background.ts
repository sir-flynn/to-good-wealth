import { hasDream } from '../../net/hasDream'
import { priceNow } from '../../net/priceNow'
import { towardsDream } from '../../ui/logic/progress'
import type { Dream, GameState } from '../../net/protocol'
import type { Layers } from '../ambience'
import type { Playlist } from '../playlists'
import { find, hasWon, isWatching } from './cue'
import { DREAM_SOUNDS, PLACE_SOUNDS } from './places'

export interface Sky {
  phase: 'dawn' | 'day' | 'dusk' | 'night'
  weather: 'clear' | 'breeze' | 'haze' | 'rain' | 'storm'
  intensity: number
  wind: number
}

export interface Programme { playlist: Playlist; scene: string }

const isLate = ({ phase }: Sky) => phase === 'dusk' || phase === 'night'

/** Playlists in the same scene swap only when a track ends: the day is shorter than a tune. */
export function musicFor(state: GameState | null, myId: string | null, sky: Sky, stretch: boolean): Programme {
  if (!state) return { playlist: 'title', scene: 'title' }
  if (state.phase === 'lobby') return { playlist: 'lobby', scene: 'lobby' }
  if (state.phase === 'over') return { playlist: hasWon(state, myId) && !isWatching(state, myId) ? 'victory' : 'results', scene: 'over' }
  if (stretch) return { playlist: 'final-stretch', scene: 'stretch' }
  if (find(state, myId)?.ring === 'outer') return { playlist: isLate(sky) ? 'good-life-evening' : 'good-life-day', scene: 'outer' }
  return { playlist: isLate(sky) ? 'grind-late' : 'grind-day', scene: 'inner' }
}

/** Whether anyone can nearly afford their dream. Once true it takes a real reversal to undo, so the music does not dither. */
export function isFinalStretch(state: GameState | null, already: boolean): boolean {
  if (!state || state.phase === 'lobby' || state.phase === 'over') return false
  const [money, short] = already ? [0.5, 2] : [0.75, 1]
  return state.players.some((player) => {
    const dream = state.dreams.find((d) => d.id === player.dreamId)
    return !!dream && !hasDream(player) && player.ring === 'outer' && towardsDream(player) >= priceNow(dream) * money && player.stamps.length >= dream.stamps - short
  })
}

/** The terrace by time of day, the weather over it, and on top wherever the current player has gone. */
export function layersFor(state: GameState | null, myId: string | null, sky: Sky): Layers {
  const place = placeLayer(state)
  const terrace = place ? 0.35 : 1
  const layers: Record<string, number> = { [isLate(sky) ? 'amb-lake-dusk' : 'amb-desert-morning']: terrace }
  if (sky.phase === 'night') layers['amb-fireplace'] = 0.3 * terrace
  if (sky.weather === 'rain' || sky.weather === 'storm') layers['amb-rain'] = 0.3 + 0.7 * sky.intensity
  if (sky.weather === 'breeze' || sky.weather === 'storm') layers['amb-wind-high'] = 0.2 + 0.6 * sky.wind
  if (place) layers[place] = 0.9
  else if (state && atWork(state, myId)) layers[sky.phase === 'day' ? 'amb-office' : 'amb-commute'] = 0.25
  return layers
}

function placeLayer(state: GameState | null): string | null {
  const card = state?.phase === 'card' ? state.card : null
  if (!state || !card) return null
  if (card.place) return PLACE_SOUNDS[card.place.category]
  const player = card.kind === 'dream' ? find(state, state.turnId) : undefined
  const here = player && (state.outer[player.pos]?.dreamId as Dream['id'] | undefined)
  return here ? DREAM_SOUNDS[here] : null
}

function atWork(state: GameState, myId: string | null): boolean {
  return state.phase !== 'lobby' && state.phase !== 'over' && find(state, myId)?.ring === 'inner'
}
