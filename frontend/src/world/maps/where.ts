/**
 * Where a map lies about a place. A place may use a map whose middle is somewhere else, so that neighbours share one. Imports
 * nothing, because the baker runs this file in Node: the maps are made and drawn by the same sums.
 *
 * Every map is laid out by distance and bearing from its own middle. Seen from a place, a nearby map is moved and turned a little,
 * and that is enough for the four nearest. The two widest bend too much, and need the whole turn of the ball.
 */
const RAD = Math.PI / 180
/** Metres from the middle of the earth, as the planet is drawn. */
export const EARTH = 6_384_000
/** The most of a map's width that a place may lie from its middle. The next map in then still fits within this one. */
export const SHARE = 0.2
/** A map wider than this from middle to edge is found by turning the ball. */
const BENDS = 300_000

/** `turn`: degrees taken off every bearing, so 0 has true north at the top. */
export interface Spot { lat: number; lng: number; turn: number }

/** Metres to the right of a spot and up from it, to latitude and longitude. */
export function toEarth({ lat, lng, turn }: Spot, right: number, up: number): [lat: number, lng: number] {
  const far = Math.hypot(right, up) / EARTH
  const bearing = Math.atan2(right, up) - turn * RAD
  const a = lat * RAD
  const s = Math.sin(a) * Math.cos(far) + Math.cos(a) * Math.sin(far) * Math.cos(bearing)
  const east = Math.atan2(Math.sin(bearing) * Math.sin(far) * Math.cos(a), Math.cos(far) - Math.sin(a) * s)
  return [Math.asin(Math.min(1, Math.max(-1, s))) / RAD, ((((lng + east / RAD + 180) % 360) + 360) % 360) - 180]
}

/** The way back: metres to the right of a spot and up from it. */
export function fromEarth({ lat, lng, turn }: Spot, atLat: number, atLng: number): [right: number, up: number] {
  const a = lat * RAD
  const b = atLat * RAD
  const o = (atLng - lng) * RAD
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(o / 2) ** 2
  const far = 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)))
  const bearing = Math.atan2(Math.sin(o) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(o)) + turn * RAD
  return [Math.sin(bearing) * far, Math.cos(bearing) * far]
}

type Three = [number, number, number]
/** A spot's own axes on the ball: right, away from the ground, and down the map. */
function axes({ lat, lng, turn }: Spot): [Three, Three, Three] {
  const [a, o, t] = [lat * RAD, lng * RAD, turn * RAD]
  const out: Three = [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]
  const east: Three = [-Math.sin(o), Math.cos(o), 0]
  const north: Three = [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)]
  const mix = (p: Three, k: number, q: Three, m: number) => p.map((value, i) => value * k + q[i] * m) as Three
  return [mix(east, Math.cos(t), north, Math.sin(t)), out, mix(north, -Math.cos(t), east, Math.sin(t))]
}

export interface Lie {
  /** Where the place is on the map: metres right of its middle, and down from it. The map comes into view round this point. */
  x: number
  z: number
  /** What a step of one metre right, and one down, about the place becomes on the map: right, down, right, down. */
  step: [number, number, number, number]
  /** Turns a direction from the middle of the earth in the place's axes into the map's, row by row. Null where `step` is enough. */
  ball: number[] | null
}

/** Whether a map was made about this very place, and turned with it. */
export const isOwn = (map: Spot, place: Spot) => map.lat === place.lat && map.lng === place.lng && map.turn === place.turn

/** How a map lies about a place. For a map of the place's own it is nothing moved and nothing turned. */
export function lieOf(map: Spot & { half: number }, place: Spot): Lie {
  const [x, up] = fromEarth(map, place.lat, place.lng)
  const on = axes(map)
  const from = axes(place)
  const ball = on.flatMap((row) => from.map((column) => row.reduce((sum, value, i) => sum + value * column[i], 0)))
  // measured a short way out on each side, which takes in how the map stretches there
  const D = 1000
  const at = (right: number, down: number) => onBall(ball, right, down)
  const [e, w, s, n] = [at(D, 0), at(-D, 0), at(0, D), at(0, -D)]
  const step = [e[0] - w[0], e[1] - w[1], s[0] - n[0], s[1] - n[1]].map((value) => value / 2 / D) as Lie['step']
  return { x, z: -up || 0, step, ball: map.half > BENDS ? ball : null }
}

function onBall(m: number[], x: number, z: number): [number, number] {
  const r = Math.hypot(x, z)
  const s = r ? Math.sin(r / EARTH) / r : 0
  const [p, q, t] = [x * s, Math.cos(r / EARTH), z * s]
  const right = m[0] * p + m[1] * q + m[2] * t
  const out = m[3] * p + m[4] * q + m[5] * t
  const down = m[6] * p + m[7] * q + m[8] * t
  const flat = Math.hypot(right, down)
  const k = flat ? (Math.atan2(flat, out) * EARTH) / flat : 0
  return [right * k, down * k]
}

/** Metres about the place (right, down) to metres about the middle of the map. The planet's shaders do the same sum: see `LIE`. */
export function onMap({ x, z, step, ball }: Lie, right: number, down: number): [right: number, down: number] {
  return ball ? onBall(ball, right, down) : [x + right * step[0] + down * step[2], z + right * step[1] + down * step[3]]
}

/** Whether a place may use a map. Its own middle need not be the map's, but the maps within must still fit. */
export const mayShare = (map: Spot & { half: number }, { lat, lng }: { lat: number; lng: number }) => Math.hypot(...fromEarth(map, lat, lng)) <= 2 * map.half * SHARE + 1

/**
 * `onMap` for a shader. `about` is metres from the place, right and down; `up` the direction from the middle of the earth in the
 * place's axes. The result divided by `half` runs from -1 to 1 across the picture, and its second part grows down the page.
 */
export const LIE = `vec2 onFlat(vec2 about,vec2 at,vec4 stride){return at+about.x*stride.xy+about.y*stride.zw;}
vec2 onBall(vec3 up,mat3 ball){vec3 m=up*ball;float s=length(m.xz);return m.xz*(s>0.?atan(s,m.y)*${EARTH}./s:0.);}`
