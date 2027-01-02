import { readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const SQUEEZED = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt'])
const weights = new Map()

/** What a file weighs on its way to a player. The site squeezes words and code; pictures, fonts and sounds are squeezed already. */
function weight(file) {
  if (!weights.has(file)) weights.set(file, SQUEEZED.has(extname(file)) ? gzipSync(readFileSync(file)).length : statSync(file).size)
  return weights.get(file)
}

/** As the server does, an address that names no file, such as an invitation, gets the page itself. */
function fileAt(folder, address) {
  const name = decodeURIComponent(new URL(address).pathname)
  return join(folder, extname(name) ? name : 'index.html')
}

/** What these addresses of a built page come to. A file asked for twice counts once, as the browser keeps it. */
export function total(folder, addresses) {
  const files = new Set(addresses.map((address) => fileAt(folder, address)))
  return { files: files.size, bytes: [...files].reduce((sum, file) => sum + weight(file), 0) }
}
