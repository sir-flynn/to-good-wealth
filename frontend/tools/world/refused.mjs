// Turns away what lies in the same service or store as files we use, and may not be used in a game that earns money. Whatever fetches for the
// world asks here first, with the whole address or the name of a file: allowed(address) gives it back, or throws.
const EOX = /(^|\.)eox\.at\.?$/
/** The only two of EOX's pictures under Creative Commons Attribution, by the names its service gives them, and their ids in sources.mjs. */
const EOX_LAYERS = { 's2cloudless_3857': 'sentinel-2-2016', 's2cloudless-2017_3857': 'sentinel-2-2017' }
/** The Scottish survey is the only one on our list, so no point cloud may come in at all. Another country's needs a rule of its own. */
const POINTS = /\.(las|laz)(?![a-z0-9])/i

/** The layers an address asks EOX for, in its path or after its question mark. */
function layersIn({ pathname, searchParams }) {
  const within = /^\/wmts\/1\.0\.0\/([^/]+)\//.exec(pathname)?.[1]
  const asked = [...searchParams].filter(([name]) => /^layers?$/i.test(name)).flatMap(([, value]) => value.split(','))
  return [...(within ? [within] : []), ...asked]
}

export function allowed(address) {
  const text = String(address)
  if (POINTS.test(decodeURIComponent(text))) throw new Error(`"${text}" is a point cloud. Those of the Scottish survey may not be used commercially: use its height grids`)
  if (!URL.canParse(text)) return address
  const url = new URL(text)
  if (!EOX.test(url.hostname)) return address
  const layers = layersIn(url)
  if (!layers.length) throw new Error(`"${text}" does not say which of EOX's pictures it is`)
  const wrong = layers.find((layer) => !Object.hasOwn(EOX_LAYERS, layer))
  if (wrong) throw new Error(`"${wrong}" is not one of EOX's pictures we may use, which are ${Object.keys(EOX_LAYERS).join(' and ')}`)
  return address
}
