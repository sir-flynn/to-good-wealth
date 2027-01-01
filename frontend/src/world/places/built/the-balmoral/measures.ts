import type { Spot } from '../../kit/building/Faces'

// The Balmoral in metres. Its north front looks 16 degrees west of north, and the street, the bridge, the station and the market roof all lie square to
// it: turned by that much, u runs east along Princes Street and v south across the valley. Heights are above the street at the door, as
// the list of historic buildings and the hotel itself give them, or as they are read off photographs.

export const TURN = 16
/** Half of the square, how wide a corner pavilion is, and how far the walls between stand back from it. */
export const [HALF, PAVILION, BACK] = [27.5, 10, 0.7]
export const SIDE = HALF * 2
/** The floors: first, second, third, the great cornice, the eaves, and the flat of the roof. */
export const [FIRST, SECOND, THIRD, CORNICE, EAVES, ROOF] = [5.2, 10, 14.2, 18.4, 23, 32]
/** The foot of the wall towards the station, and how far the steps beside the west front fall. */
export const [STATION, STEPS] = [-13.2, -13]
/** The clock tower: its middle, half its side, the arcade under its clocks, their middles, where its walls end, and the crown. */
export const TOWER = { at: [0, -23.6] as Spot, half: 4.6, arcade: 37.4, stage: 39.2, dial: 43, wall: 47, lantern: 51.6, crown: 54, top: 57.2 }
/** What the hands show: three minutes more than the evening light does. It is right once a year. */
export const CLOCK = { hour: 8, minute: 7 }
/** The court within. */
export const COURT = [-8.5, -9, 8.5, 11] as const

export const [STONE, PALE, SOOT, DEEP] = ['#9a9080', '#b3aa98', '#6f675b', '#504a41']
/** The same for the neighbours. */
export const PALER = '#bdb19a'
export const [SLATE, LEAD, IRON, DOOR] = ['#454b57', '#8b9196', '#3a3d40', '#1f2f29']

/** Princes Street from the hotel to the shops: kerbs and the middle of the carriageway. */
export const STREET = { south: -34, north: -52, shops: -58, from: -190, to: 300 }
/** The even rows on both sides of the street beyond the bridge, which end where it bends round the hill: where each front stands, and where each row begins. */
export const WATERLOO = { north: -58, south: -27, from: [66, 108], to: 296 } as const
/** The lamp posts of the street that shine on wet stone before whoever arrives: along its south side, and along its north side. */
const ALONG = [STREET.south + 0.8, STREET.north - 0.8] as const
export const LAMPS: readonly Spot[] = [...[-62, -50, -36, -22, 21, 62, 92].map((u): Spot => [u, ALONG[0]]), ...[-84, -56, -28, 0, 24, 62, 92].map((u): Spot => [u, ALONG[1]])]
/** The ground itself lies so far under the paving. */
export const UNDER = 0.35
/** The flat roof of the market, west of the steps. */
export const MARKET = { west: -122, east: -37.5, north: -28.5, south: 36, top: 1.5 }
/** The bridge beside the east front: its two sides, and where its iron begins and ends. */
export const BRIDGE = { west: 30.5, east: 50.5, north: -27.5, iron: [46, 160], south: 196 } as const
/** The station's roofs: their edges, and the heights of their gutters and ridges. */
export const SHED = { west: -104, east: 136, north: 43, south: 140, gutter: -11.2, ridge: -8.8 }
/** Register House across the street, and the old post office beyond the bridge. */
export const REGISTER = { middle: 26, half: 24, front: -72, deep: 50 }
export const POST = [55, -27, 99, 62] as const

/** A spot so many metres from the pin in a direction, in degrees from true north. */
export const towards = (metres: number, bearing: number): Spot => {
  const a = (bearing + TURN) * Math.PI / 180
  return [Math.sin(a) * metres, -Math.cos(a) * metres]
}
export const CASTLE = towards(800, 234)
export const MONUMENT = towards(240, 258)
export const CALTON = { tower: towards(460, 69), temple: towards(520, 66) }
export const GILES = towards(380, 193)
export const SPIRE = towards(540, 218)
export const SPIRAL = towards(220, 10)

