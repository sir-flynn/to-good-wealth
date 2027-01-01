// The ground that is kept quiet about each private home, and how far the spot on the list is from the home itself. Anybody can see on a map
// where the streets, lamps and woods stop, so that tells nothing new: it is a circle about the spot on the list, which was drawn at
// random a good way from the home. All of this may be read by anybody, and still leaves many square kilometres, though few where there are few
// houses: whoever has pictures from space need only look at those. The real positions are in a file that is never in git, for checking, and nothing
// here ever says one, as what the baker says may end up in a log.
import { existsSync, readFileSync } from 'node:fs'
import { fromEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { HUSH, homesOn, isBare } from './homes.mjs'

/** Metres from a private home to the spot on the list, at the least and at the most. Any spot between is as likely as another: spots.mjs draws it. */
export const AWAY = { least: 1100, most: 2500 }
/** Metres about the spot on the list that are kept quiet. So nothing is drawn within HUSH of the home, wherever it is. */
export const QUIET = AWAY.most + HUSH
/** Metres from a private home within which no other place may be, as its pictures would show it. */
const BESIDE = 300

export const apart = (a, b) => Math.hypot(...fromEarth({ lat: a.lat, lng: a.lng, turn: 0 }, b.lat, b.lng))
export const isSpot = (spot) => Number.isFinite(spot?.lat) && Number.isFinite(spot?.lng) && Math.abs(spot.lat) <= 85 && Math.abs(spot.lng) <= 180

/** The circles to keep quiet, for all the private homes on the list. They come from the list alone, so that they cannot tell more than it does. */
export const quietRound = (sites) => sites.filter(isBare).map(({ lat, lng }) => ({ lat, lng, metres: QUIET }))

/** What is wrong with where the list has a private home, which really stands at `home`. */
export function awayFaults(site, home) {
  if (!isSpot(home)) return [`${site.id} is not in the private file, or has no position there that can be read`]
  const far = apart(home, site)
  if (far < AWAY.least) return [`${site.id} is on the list too near where it really is`]
  return far > AWAY.most ? [`${site.id} is on the list so far from where it really is that the quiet ground does not cover it`] : []
}

/** Less built ground than this, in square kilometres, leaves few houses to choose from. */
const LITTLE = 1
/**
 * Square kilometres of built ground in the ring where a private home may be, going by the spot on the list alone, as anybody can work out.
 * `map` is one that holds the whole ring, with its own survey of the ground as `cover`.
 */
export function builtAbout(site, map, cover) {
  const size = Math.sqrt(cover.length)
  const step = (2 * map.half) / size
  const [x, up] = fromEarth({ turn: 0, ...map }, site.lat, site.lng)
  let built = 0
  for (let i = 0; i < cover.length; i++) {
    if (cover[i] !== KIND.built) continue
    const far = Math.hypot((i % size + 0.5) * step - map.half - x, map.half - (Math.floor(i / size) + 0.5) * step - up)
    if (far >= AWAY.least && far <= AWAY.most) built++
  }
  return built * (step / 1000) ** 2
}

/** What the private file says of where the homes really are. */
export function readHomes(path) {
  let told
  try {
    told = existsSync(path) && JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    told = null // what it says is not repeated
  }
  if (!told) throw new Error('The private file of homes is not where you say, or cannot be read')
  return told
}

/**
 * Holds the list against the private file of where the homes really are, `{ "<id>": { "home": { "lat", "lng" } } }`. It has to be named if
 * any of `maps`, those that are wanted, shows the ground about one. No map may have its middle near a real home either, nor another place be beside one.
 * Where `built` gives the built ground about a home and there is little, `say` is told, and nothing stops: that is for whoever bakes to know, and for no log that others read.
 */
export function checkHomes(path, { sites, maps, built = () => null, say = () => {} }) {
  const homes = sites.filter(isBare)
  if (path === undefined) {
    const near = homes.filter((home) => maps.some((map) => homesOn(map, quietRound([home])).length))
    if (near.length) throw new Error(`These maps show the ground about ${near.map(({ id }) => id).join(', ')}: name the private file of where they really are with --homes`)
    return
  }
  const told = readHomes(path)
  const faults = homes.flatMap((site) => {
    const home = told[site.id]?.home
    const found = awayFaults(site, home)
    if (!isSpot(home)) return found
    for (const map of maps) if (apart(home, map) < AWAY.least) found.push(`${map.id} has its middle too near where ${site.id} really is`)
    for (const other of sites) if (!other.home && apart(home, other) < BESIDE) found.push(`${other.id} is beside where ${site.id} really is`)
    return found
  })
  if (faults.length) throw new Error(faults.join('\n'))
  for (const site of homes) {
    const found = built(site)
    if (found !== null && found < LITTLE) say(`There is little built ground about the spot of ${site.id}, so whoever has pictures from space has few houses to choose from`)
  }
}
