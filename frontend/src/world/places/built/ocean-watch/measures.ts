import type { Spot } from '../../kit/building/Faces'

// The ship is invented, after the ocean class of research ships: 47 metres overall and 10.4 in the beam, everything forward and a clear
// deck aft. u runs along her from the stern to the bow, v towards starboard, and y up from the water. Nought is amidships.

/** She lies with her bow to 070 degrees: twenty degrees anticlockwise from east. */
export const TURN = 20
/** Cameras are counted from the ground, which lies this far under the water here. */
export const SEA = 2.5
export const LONG = 47
/** From metres before her stern, as her drawings count, to u. */
export const along = (x: number) => x - LONG / 2
/** The decks: where the work is done, beside the house, and on its three roofs; then the bridge, its windows and its roof. */
export const [WORK, MAIN, BOAT, UPPER] = [2.5, 4.95, 8, 10.6]
export const BRIDGE = { sill: 11.6, head: 12.7, roof: 13.05 }

export const NAVY = '#22324f'
export const WHITE = '#dfded6'
export const DECK = '#7f8a86'
export const OCHRE = '#c9853f'
export const DARK = '#24282c'
export const GREY = '#8d9292'

/** A spot so many metres off amidships at a true bearing. */
export const off = (bearing: number, metres: number): Spot => {
  const turn = (bearing - 90 + TURN) * Math.PI / 180
  return [Math.cos(turn) * metres, Math.sin(turn) * metres]
}

export interface Whale {
  at: Spot
  /** Degrees to starboard of the ship's own heading. */
  heading: number
  long: number
  /** How far the line through her middle lies under the water, and how much higher her head lies than her tail, as shares of her length. */
  deep: number
  rise: number
  /** Degrees she leans to starboard at her tail and at her head, which brings up the eye on her port side. */
  roll: readonly [tail: number, head: number]
  /** Metres that her breath goes. */
  blow?: number
}
/** The one who has come alongside and looks up at the deck; the mother, out where somebody arrives; and her calf. */
export const WHALES: readonly Whale[] = [
  { at: [-8.6, 11.4], heading: 2, long: 11.5, deep: 0.012, rise: 0.02, roll: [10, 41], blow: 2.9 },
  { at: [0.8, 28], heading: 38, long: 11.5, deep: 0.014, rise: 0.022, roll: [5, -4], blow: 4.5 },
  { at: [-5.4, 30], heading: 30, long: 5, deep: 0.02, rise: 0.05, roll: [0, 6] },
]
/** Where the fourth goes down. */
export const TAIL: Spot = [-18.5, 19.5]
export const BUOY: Spot = [26, 15]
