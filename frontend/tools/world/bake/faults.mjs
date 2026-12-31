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
const places = (value) => String(value).split('.')[1]?.length ?? 0

/** `hidden` is the private list, { name, lat, lng }, which is never in git. */
export function siteFaults(site, { hidden = [] } = {}) {
  const found = []
  const { id, name, lat, lng, home, near, look, width } = site
  if (!(Math.abs(lat) <= 85 && Math.abs(lng) <= 180)) found.push(`${id} is nowhere on earth`)
  if (!(look >= 0 && look < 360) || !(width >= 5 && width <= 500)) found.push(`${id} does not say which way it is looked at, or how wide it is`)
  if (home) {
    // the owner's decision: these stand where they stand, and nothing more is told of them
    if (places(lat) > 3 || places(lng) > 3) found.push(`${id} is a private home, and is placed more closely than a hundred metres`)
    if (near) found.push(`${id} is a private home, and says what it was found by`)
  } else if (!near?.id || !near.name || !near.read) found.push(`${id} does not say what it was found by, and when`)
  for (const each of hidden) {
    if (!home && each.name && [id, name].filter(Boolean).some((mine) => mine.toLowerCase() === each.name.toLowerCase())) found.push(`${id} is on the private list`)
    if (!home && Number.isFinite(each.lat) && metresApart(site, each) < 300) found.push(`${id} is beside a place on the private list`)
  }
  return found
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
