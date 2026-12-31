import { readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const SQUEEZED = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt'])
const weights = new Map()

/** What a file weighs on its way to a player. The site squeezes words and code; pictures, fonts and sounds are squeezed already. */
export function weight(page, address) {
  const { pathname } = new URL(address)
  const file = join(page, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))
  if (!weights.has(file)) weights.set(file, SQUEEZED.has(extname(file)) ? gzipSync(readFileSync(file)).length : statSync(file).size)
  return weights.get(file)
}

export const total = (page, addresses) => ({ files: addresses.length, bytes: addresses.reduce((sum, address) => sum + weight(page, address), 0) })
