// What must be right about a picture or a place before anything is made of it. Each gives back what is wrong, in words.
import { KIND } from './cover.mjs'
import { fromEarth } from '../../../src/world/maps/where.ts'

/** The share of a picture's squares, 32 by 32 dots, for which something is true. */
function shareOfSquares(size, test) {
  const wide = Math.max(8, size / 64)
  let yes = 0
  let all = 0
  for (let y = 0; y + wide <= size; y += wide) for (let x = 0; x + wide <= size; x += wide) {
    all++
    if (test(x, y, wide)) yes++
  }
  return yes / all
}

/** Blank tiles come as ordinary answers, of one colour from edge to edge. Open sea is nearly so, and is let pass. */
export function blankShare({ colour, height, cover, size }) {
  return shareOfSquares(size, (left, top, wide) => {
    const first = (top * size + left) * 3
    let land = 0
    for (let y = top; y < top + wide; y += 2) for (let x = left; x < left + wide; x += 2) {
      const i = y * size + x
      for (let k = 0; k < 3; k++) if (Math.abs(colour[i * 3 + k] - colour[first + k]) > 1) return false
      if (cover?.[i] === KIND.snow || (cover?.[i] === KIND.water && colour[first] < 200)) return false // snow is as white as a picture can be, and a wide river as plain
      if (height[i] > 4) land++
    }
    return land > (wide * wide) / 8 || colour[first] > 200 || colour[first] + colour[first + 1] + colour[first + 2] === 0
  })
}

/** White and without colour, where there is neither snow, bright sand nor high ground. */
export function cloudShare({ colour, height, cover, size }) {
  let white = 0
  for (let i = 0; i < size * size; i++) {
    const [r, g, b] = [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]]
    const least = Math.min(r, g, b)
    if (least > 170 && Math.max(r, g, b) - least < 26 && height[i] < 2200 && ![50, 60, 70].includes(cover?.[i])) white++
  }
  return white / size / size
}

export function pictureFaults({ id, colour, height, cover, size, cloudy = 0.01 }) {
  const found = []
  if (colour.length !== size * size * 3 || height.length !== size * size) return [`${id} is of the wrong size`]
  const blank = blankShare({ colour, height, cover, size })
  if (blank > 0.004) found.push(`${id} is blank over ${(blank * 100).toFixed(1)}% of it`)
  const cloud = cloudShare({ colour, height, cover, size })
  if (cloud > cloudy) found.push(`${id} has cloud over ${(cloud * 100).toFixed(1)}% of it`)
  if (height.some((metres) => !Number.isFinite(metres) || metres < -11_500 || metres > 9000)) found.push(`${id} has heights that cannot be`)
  return found
}

const metresApart = (a, b) => Math.hypot(...fromEarth({ ...a, turn: 0 }, b.lat, b.lng))
const decimals = (value) => String(value).split('.')[1]?.length ?? 0

/** All that may be told of a private home, and one width for every one of them, so that it says nothing. */
const TOLD_OF_A_HOME = ['id', 'grade', 'lat', 'lng', 'look', 'width', 'home', 'on']
export const HOME_WIDTH = 60
/** On an estate that is drawn with care, as well: the part of OpenStreetMap it is in, and circles that hold every house of it. */
const TOLD_OF_AN_ESTATE = [...TOLD_OF_A_HOME, 'extract', 'estate']
/** Two decimals, which is a kilometre, are all that is told of where a private home is. Even a third would pick out a street. */
const closer = ({ lat, lng }, most = 2) => decimals(lat) > most || decimals(lng) > most
/** Metres from where the list has a private home within which everything else is told as roughly. */
const ABOUT = 2000

/** A map round a private home may not give away more closely where it is than the home's own entry does. */
export const mapFaults = (map, homes) => (closer(map) && homes.some((home) => map.id.startsWith(`${home.id}-`) || metresApart(home, map) < ABOUT) ? [`${map.id} has its middle too closely on a private home`] : [])

/** An estate is a few rough circles, so that not even the list of places has its real edge. */
function estateFaults(site) {
  const { id, home, estate, extract } = site
  if (!home) return [`${id} has an estate about it, and is not marked as a private home`]
  const found = extract ? [] : [`${id} does not say which extract its estate is in`]
  const rough = (each) => !closer(each) && each.metres >= 300 && each.metres <= 3000 && each.metres % 50 === 0 && Object.keys(each).every((key) => ['lat', 'lng', 'metres'].includes(key))
  if (!Array.isArray(estate) || !estate.length || estate.length > 6 || !estate.every(rough)) found.push(`${id} does not give its estate as a few rough circles`)
  else if (!estate.some((each) => metresApart(each, site) < each.metres)) found.push(`${id} does not stand on its estate`)
  return found
}

/** Letters and digits alone, so that no space, dash, accent or capital hides a name. */
const bare = (text) => plain(text).replace(/[^\p{L}\p{N}]/gu, '')

/** `hidden` is the private list, { name, lat, lng }, which is never in git. A name on it may be only the part that would give a place away. */
export function siteFaults(site, { hidden = [] } = {}) {
  const found = []
  const { id, name, lat, lng, home, near, look, width, tall } = site
  if (!(Math.abs(lat) <= 85 && Math.abs(lng) <= 180)) found.push(`${id} is nowhere on earth`)
  if (!(look >= 0 && look < 360) || !(width >= 5 && width <= 500)) found.push(`${id} does not say which way it is looked at, or how wide it is`)
  if (home) {
    // the owner's decision: these stand where they stand, and nothing more is told of them
    // but on an estate the spot is no home's: plotFaults wants it on the golf course, and there is no such spot with two decimals
    if (closer(site, site.estate ? 3 : 2)) found.push(`${id} is a private home, and is placed more closely than a kilometre`)
    const more = Object.keys(site).filter((key) => !(site.estate ? TOLD_OF_AN_ESTATE : TOLD_OF_A_HOME).includes(key))
    if (more.length) found.push(`${id} is a private home, and tells its ${more.join(' and its ')}`)
    if (width !== HOME_WIDTH) found.push(`${id} is a private home, and its width is not the ${HOME_WIDTH} metres that every one is given`)
  } else if (!near?.id || !near.name || !near.read) found.push(`${id} does not say what it was found by, and when`)
  if (site.estate) found.push(...estateFaults(site))
  if (tall && !((tall.metres > 2 && tall.metres < 900) !== (tall.storeys > 0 && tall.storeys < 200) && tall.from)) found.push(`${id} does not say properly how tall it is, and who says so`)
  for (const each of hidden) {
    const secret = bare(each.name ?? '')
    if (secret && [id, name, near?.name, tall?.from].some((mine) => mine && bare(mine).includes(secret))) found.push(`${id} is on the private list`)
    if (!home && Number.isFinite(each.lat) && metresApart(site, each) < 300) found.push(`${id} is beside a place on the private list`)
  }
  return found
}

/** How many letters have to be added, taken out or changed to make one word of another. */
function lettersApart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
/** A short name is a few letters from many others that have nothing to do with it. */
const LONG = 8
/** Whether a name is all but one that is on the private list. */
const nearlyIs = (mine, secret) => mine.length >= LONG && secret.length >= LONG && lettersApart(mine, secret) <= 3

/**
 * What the game says of a place, `{ id, name, location, blurb }`, held against the private list. `named` is for the private homes, whose invented names
 * the owner has chosen knowing what they sound like: of those only a name that is really on the list is refused.
 */
export function toldFaults({ id, ...told }, { hidden = [], named = false } = {}) {
  const words = [id, told.name, told.location, told.blurb].filter(Boolean).map(bare)
  return hidden.some(({ name }) => {
    const secret = bare(name ?? '')
    return secret && (words.some((mine) => mine.includes(secret)) || (!named && words.slice(0, 2).some((mine) => nearlyIs(mine, secret))))
  }) ? [`The game tells of ${id} in words that are on the private list, or nearly`] : []
}

const plain = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** `thing` is what OpenStreetMap has now under the id that the site names, or null. */
export function pinFaults({ id, lat, lng, home, near }, thing) {
  if (home) return []
  if (!thing) return [`${id}: OpenStreetMap has no ${near.id}`]
  const names = Object.entries(thing.tags ?? {}).filter(([key]) => /^(alt_|official_|old_)?name(:|$)/.test(key)).map(([, value]) => plain(value))
  if (!names.some((each) => each.includes(plain(near.name)))) return [`${id}: ${near.id} is not called "${near.name}"`]
  const away = metresApart({ lat, lng }, thing)
  return away > (near.within ?? 150) ? [`${id}: ${near.id} is ${Math.round(away)} metres off, not within ${near.within ?? 150}`] : []
}

const FROM_SPACE = ['blue-marble', 'sentinel-2-2016', 'sentinel-2-2017']
/** The credits that a finished file cannot do without, going by what it is. `plain` is the nearest map of a private home, with nothing drawn on it. */
export function creditFaults({ kind, id, level, sources, parts }, { plain = false } = {}) {
  const lacks = (what, ...any) => (any.some((source) => sources.includes(source)) ? [] : [`${id} does not credit ${what}`])
  const heights = sources.some((source) => source.startsWith('heights-')) ? [] : [`${id} does not credit its heights`]
  if (kind === 'site') return [...heights, ...lacks('its ground', 'worldcover'), ...(parts.some(({ name }) => name === 'osm') ? lacks('its outlines', 'openstreetmap') : [])]
  return [...heights, ...lacks('its picture', ...FROM_SPACE), ...lacks('its lights', 'black-marble'), ...lacks('its coast or its ground', 'natural-earth', 'worldcover'), ...(level === 6 && !plain ? lacks('its outlines', 'openstreetmap') : [])]
}
