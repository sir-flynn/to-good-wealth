import type { Spot } from '../../kit/building/Faces'

// The beach of a long low strip of coral, the jetty with its four huts, and the mountain across the lagoon. Metres and degrees from north. u is east,
// v is south, and both are nought where the jetty meets the sand. Heights here are above the lagoon, which `level` finds on any land.

const RAD = Math.PI / 180

/** A spot so many metres from another, towards a bearing. */
export const go = ([u, v]: Spot, bearing: number, far: number): Spot => [u + Math.sin(bearing * RAD) * far, v - Math.cos(bearing * RAD) * far]

/** The way from the sand straight out to the mountain, and the two ends of it. */
export const OUT = 281
export const MOUNTAIN = go([0, 0], OUT, 3600)
/** From the middle of the mountain to the reef, where the ocean breaks. */
export const REEF = 4130

/** A spot of the beach by its metres towards the water and southwards along it, and back. */
export const beach = (out: number, along: number): Spot => go(go([0, 0], OUT, out), OUT - 90, along)
const [EU, EV] = [Math.sin(OUT * RAD), -Math.cos(OUT * RAD)]
export const onBeach = (u: number, v: number): readonly [out: number, along: number] => [u * EU + v * EV, u * EV - v * EU]
/** How far out the edge of the water lies. The finishes of sand and water say the same in their own tongue. */
export const edge = (along: number) => 12.1 + 2.2 * Math.sin(along / 33) + 1.1 * Math.sin(along / 13 + 1) + 1.2 * Math.sin(along / 4.1 + 1.2 * Math.sin(along / 9))
export const EDGE = 'float edge(float a){return 12.1+2.2*sin(a/33.)+1.1*sin(a/13.+1.)+1.2*sin(a/4.1+1.2*sin(a/9.));}'
/** How far up the sand the last small wave has run, in bows that meet in points, and how far any of them comes. `EDGE` goes before it. */
export const RUN = 'float run(float a){float t=uTime*.42;return .2+(1.7+.6*sin(t+a*.07))*(.1+1.2*sqrt(abs(sin(a*.19+.8*sin(a*.13)+.1*t)))+.3*abs(sin(a*.67+1.)));}'

/** The sand so many metres in from the water, and its floor as shallow as a camera needs it: the finish of the water draws the true depth. */
export const FLOOR = -0.7
export const sand = (inland: number) => (inland < 0 ? Math.max(FLOOR, inland / 12) : 2.3 * Math.tanh(inland / 27.6))

/** The jetty: how wide, how high and how long, and which way it runs at its foot and at its end. */
export const JETTY = { wide: 2.4, deck: 2.3, long: 95, from: 290, to: 262 } as const
const heading = (far: number) => JETTY.from + (JETTY.to - JETTY.from) * far / JETTY.long
const line = Array.from({ length: JETTY.long }).reduce<Spot[]>((spots, _, i) => [...spots, go(spots[i], heading(i + 0.5), 1)], [[0, 0]])
/** A spot so far along the jetty, and to the right of its middle. */
export function jetty(far: number, right = 0): Spot {
  const i = Math.min(JETTY.long - 1, Math.max(0, Math.floor(far)))
  const [[a, b], [c, d]] = [line[i], line[i + 1]]
  return go([a + (c - a) * (far - i), b + (d - b) * (far - i)], heading(far) + 90, right)
}

/** Each hut: where its branch leaves the jetty, which way that runs and how far, and which way its terrace looks. */
const huts = [{ far: 27, side: 1, off: 55, long: 7, looks: 330 }, { far: 46, side: -1, off: 62, long: 7, looks: 250 }, { far: 62, side: 1, off: 58, long: 8, looks: 322 }, { far: 86, side: -1, off: 30, long: 7, looks: 284 }] as const
/** From the edge of the deck behind, where the branch arrives, to the middle of a hut. */
const BACK = 4.4
export const HUTS = huts.map(({ far, side, off, long, looks }) => {
  const foot = jetty(far, side * JETTY.wide / 2)
  const door = go(foot, heading(far) + side * off, long)
  const [u, v] = go(door, looks, BACK)
  return { foot, door, u, v, looks, /** As a turn of its own axes, in which the terrace looks along z. */ turn: (180 - looks) * RAD }
})
/** Posts of the jetty that carry a lamp, metres from its foot. */
export const LAMPS = [1, 17, 33, 49, 65, 81, 94]
export const LAMP_HIGH = 3.45

/** Where somebody arrives, on the beach. */
export const ARRIVAL: readonly [out: number, along: number] = [-12.5, 18]
/** The two palms that the hammock hangs between. */
export const PALMS: readonly [Spot, Spot] = [beach(6, 22.2), beach(5.6, 28.8)]
