// Turns away what lies in the same service or store as files we use, and may not be used in a game that earns money. Whatever fetches for the
// world asks here first: allowed(address) gives back what it was given, or throws. It takes an address, a URL or the name of a file.
//
// The baker has one gate, which its small downloads (get), its large ones (bringLarge) and every place they are sent on to all go through.
// So one call there, in bake/net.mjs, covers them all:
//
//   import { allowed as mayUse } from '../refused.mjs'
//
//   function allowed(address, from) {
//     const url = mayUse(new URL(address, from))
//     ...and then its own list of hosts, as before
//   }
const EOX = /(^|\.)(eox\.at|s2maps(-tiles)?\.eu)\.?$/
/** The only two of EOX's pictures under Creative Commons Attribution, by the names its service gives them, and their ids in sources.mjs. */
const EOX_LAYERS = { 's2cloudless_3857': 'sentinel-2-2016', 's2cloudless-2017_3857': 'sentinel-2-2017' }
/** The two ways to ask EOX for a tile: with everything in the path, and with everything after a question mark. */
const TILE = /^\/wmts\/1\.0\.0\/([\w-]+)\/[\w-]+\/[\w-]+\/\d+\/\d+\/\d+\.(jpe?g|png)$/
const ASKED = /^\/wmts\/?$/
/** The Scottish survey is the only one on our list, so no point cloud may come in at all. Another country's needs a rule of its own. */
const POINTS = /\.(las|laz|lazx|zlas|copc|e57)(?![a-z0-9])/i
const POINTS_FOLDER = /(^|\.)(las|laz|lazx|zlas|copc|e57)$/i
/** What a question to EOX may be made of. It might read layer[] as another layer, so anything else is refused. */
const QUESTIONS = /^(service|request|version|layers?|styles?|format|tilematrixset|tilematrix|tilerow|tilecol)$/i

/** Reads %2E as a dot, and %252E too, and never fails on a stray %. */
function plain(text) {
  const read = text.replace(/%([0-7][0-9a-f])/gi, (_, code) => String.fromCharCode(Number.parseInt(code, 16)))
  return read === text ? text : plain(read)
}
/** Without what fetch would leave out of an address: spaces and the like at its ends, and tabs and new lines anywhere. */
const tidy = (text) => text.replace(/[\t\n\r]/g, '').replace(/^[\0- ]+|[\0- ]+$/g, '')

/** Whether a path leads to a point cloud. The name of a host is no path: www.las-vegas.example is a town. */
function isPoints(path) {
  const names = plain(path).split(/[\\/]/).filter(Boolean)
  return POINTS.test(names.at(-1) ?? '') || names.some((name) => POINTS_FOLDER.test(name))
}

/** The layers an address asks EOX for, in its path and after its question mark. None if it is not in a form we know. */
function layersIn({ pathname, searchParams }) {
  const within = TILE.exec(pathname)?.[1]
  if (!within && !ASKED.test(pathname)) return []
  if ([...searchParams.keys()].some((name) => !QUESTIONS.test(name))) return []
  const asked = [...searchParams].filter(([name]) => /^layers?$/i.test(name)).flatMap(([, value]) => value.split(','))
  return [...(within ? [within] : []), ...asked]
}

export function allowed(address) {
  const text = tidy(String(address))
  if (/^[\\/]{2}/.test(text)) throw new Error(`"${text}" does not say how to ask for it`)
  const url = /^[a-z][a-z0-9+.-]+:/i.test(text) && URL.canParse(text) ? new URL(text) : null // a single letter is a disk: C:\survey
  const paths = url ? [url.pathname, ...[...url.searchParams].flat()] : [text]
  if (paths.some(isPoints)) throw new Error(`"${text}" is a point cloud. Those of the Scottish survey may not be used commercially: use its height grids`)
  if (!url || !EOX.test(url.hostname)) return address
  const layers = /^https?:$/.test(url.protocol) ? layersIn(url) : []
  if (!layers.length) throw new Error(`"${text}" does not say which of EOX's pictures it is`)
  const wrong = layers.find((layer) => !Object.hasOwn(EOX_LAYERS, layer))
  if (wrong !== undefined) throw new Error(`"${wrong}" is not one of EOX's pictures we may use, which are ${Object.keys(EOX_LAYERS).join(' and ')}`)
  return address
}
