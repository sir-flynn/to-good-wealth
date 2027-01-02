// Fails when a release has grown past what is safe: node tools/world/bundleSize.mjs <folder>
// The server refuses a bundle of more than 500 MB unpacked, and that limit changes only when the server is replaced, which ends games.
import { readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const MOST = 300_000_000

export const sizeOf = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .reduce((sum, { parentPath, name }) => sum + statSync(join(parentPath, name)).size, 0)

/** What is wrong with the size of a bundle, or null. */
export const tooLarge = (folder, most = MOST) => {
  const size = sizeOf(folder)
  return size > most ? `The bundle is ${(size / 1e6).toFixed(0)} MB unpacked, more than the ${(most / 1e6).toFixed(0)} MB we allow` : null
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const folder = resolve(process.argv[2])
  const problem = tooLarge(folder)
  console.log(problem ?? `The bundle is ${(sizeOf(folder) / 1e6).toFixed(0)} MB unpacked.`)
  if (problem) process.exitCode = 1
}
