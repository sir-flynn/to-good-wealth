// Lends the invented land to a place that has been built, so that the whole way there and back can be tried without any real map.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { named } from './pack.mjs'

const LAND = fileURLToPath(new URL('../../world/test', import.meta.url))
const START = 8 // the letters and the length of the description

/** `sources`: ids from world.lock.json to name in place of the invented land, to see how long credits look. The pictures stay invented. */
export function lendLand(folder, place, sources) {
  mkdirSync(folder, { recursive: true })
  for (const name of readdirSync(LAND)) {
    const isSite = name.includes('-site-')
    if (!isSite && !sources) copyFileSync(join(LAND, name), join(folder, name))
    else {
      const file = named(retold(readFileSync(join(LAND, name)), { ...(isSite && { id: place }), ...(sources && !isSite && { sources }) }))
      writeFileSync(join(folder, file.name), file.bytes)
    }
  }
  return folder
}

/** The same file with something else in its description. */
function retold(bytes, change) {
  const end = START + bytes.readUInt32LE(4)
  const told = Buffer.from(JSON.stringify({ ...JSON.parse(bytes.toString('utf8', START, end)), ...change }))
  const start = Buffer.from(bytes.subarray(0, START))
  start.writeUInt32LE(told.length, 4)
  return Buffer.concat([start, told, bytes.subarray(end)])
}
