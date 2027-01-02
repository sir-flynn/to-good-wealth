// Whether whoever arrives at a place comes in through the air, and not through a hill or a house. The page works its way out as it builds the place,
// and here the very same is done on a finished pack, with the place as it is built and with its own door.
import { registerHooks } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'
import { transformSync } from 'rolldown/utils'
import { open, readHeights } from '../../../src/world/maps/pack.ts'
import { lieOf } from '../../../src/world/maps/where.ts'

const isOurs = (url = '') => /\/src\/.*\.ts$/.test(url)
/** One of the page's files, by the tool that builds the page, without its types. */
function written(file) {
  const { code, errors } = transformSync(file, readFileSync(file, 'utf8'))
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`)
  return code
}
registerHooks({
  // the page's own files name one another without an ending, as its builder allows
  resolve: (name, context, next) => next(/^\.\.?\//.test(name) && !/\.[cm]?[jt]s$|\.json$/.test(name) && isOurs(context.parentURL) ? (existsSync(new URL(`${name}.ts`, context.parentURL)) ? `${name}.ts` : `${name}/index.ts`) : name, context),
  // and some say things in a way that has to be written anew, and not only to lose its types, which node itself no longer does from version 26 on
  load: (url, context, next) => (isOurs(url) ? { format: 'module', source: written(fileURLToPath(url)), shortCircuit: true } : next(url, context)),
})
const src = new URL('../../../src/world/', import.meta.url)
const bring = (name) => import(new URL(name, src))
const [{ joinLayers }, { DETAILS }, { makingOf }, { wayIn }] = await Promise.all(['maps/site.ts', 'places/detail.ts', 'places/plain/making.ts', 'places/built/wayIn.ts'].map(bring))

function heightsOf(file, spot) {
  const { told, part } = open(file)
  const land = told.parts.find(({ name }) => name === 'land')
  return { data: readHeights(inflateRawSync(part.get('land')), land), width: land.width, height: land.height, half: told.half, lie: lieOf(told, spot) }
}

/** Metres of the way in to a place that lead through a `hill`, and through what is `built` there, and at how many degrees it is at its `steep`est, going by its finished pack, its line in the list and its two nearest `maps`, the nearest first, which know the hills further off. `home` is how many metres more it is on the way back, however somebody has turned the view before they go. */
export async function wayTo({ id, look, width }, pack, maps) {
  const { told, part } = open(pack)
  const site = joinLayers(Object.fromEntries(told.parts.map(({ name }) => [name, JSON.parse(inflateRawSync(part.get(name)))])))
  const [{ made }, { shown }] = await Promise.all(['making', 'shown'].map((name) => bring(`places/built/${id}/${name}.ts`)))
  const relief = maps.map((file) => heightsOf(file, { lat: told.lat, lng: told.lng, turn: told.turn ?? 0 }))
  return wayIn(id, shown, makingOf(id, site, { look, width }, relief, made), site, DETAILS.medium)
}
