// Brings the world's maps to where a build looks for them: npm run world -- --from <folder of archives>
// Without --from it fetches the archives that have been published, which is what a release does. Until then there are none, and
// the game is built without its world. --to says where they go, in place of .world. --all fails if any of them is left out.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { checkArchive, readLock } from './check.mjs'
import { isNotice } from './notices.mjs'

export const HERE = fileURLToPath(new URL('../../.world', import.meta.url))
/** GitHub sends a download of a release on to the second or third of these. */
const HOSTS = ['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com']
const PATIENCE = 10 * 60_000

/** Reads no more than was promised, from no other host, and with no token. */
export async function download({ name, address, bytes }, ask = fetch) {
  let url = new URL(address)
  for (let hops = 0; ; hops++) {
    if (url.protocol !== 'https:' || !HOSTS.includes(url.hostname)) throw new Error(`"${name}" would come from ${url.origin}, which is not allowed`)
    if (hops > 4) throw new Error(`"${name}" is sent on too often`)
    const answer = await ask(url, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(PATIENCE) })
    if (answer.status >= 300 && answer.status < 400) {
      await answer.body?.cancel()
      url = new URL(answer.headers.get('location'), url)
      continue
    }
    if (!answer.ok) throw new Error(`"${name}" could not be fetched: ${answer.status}`)
    const pieces = []
    let size = 0
    for await (const piece of answer.body) {
      size += piece.length
      if (size > bytes) throw new Error(`"${name}" is larger than the ${bytes} bytes it should be`)
      pieces.push(piece)
    }
    return Buffer.concat(pieces)
  }
}

/**
 * Puts every map and place of the archives in `to`, which is replaced only once all of them are right, and never by nothing. The notices stay behind: they are
 * for whoever opens an archive. Returns what was left out.
 */
export async function bring({ lock, from, to, ask }) {
  if (existsSync(to) && readdirSync(to).some((name) => !name.endsWith('.bin'))) throw new Error(`${to} holds more than maps, so it is left alone`)
  mkdirSync(dirname(to), { recursive: true })
  const fresh = mkdtempSync(`${to}-new-`)
  const leftOut = []
  try {
    for (const archive of lock.archives) {
      let tar
      if (from) {
        const path = join(from, archive.name)
        if (existsSync(path)) tar = readFileSync(path)
      } else if (archive.address) tar = await download(archive, ask)
      if (!tar) {
        leftOut.push(archive.name)
        continue
      }
      const notices = new Set(archive.files.filter(isNotice).map(({ name }) => name))
      for (const { name, bytes } of checkArchive(tar, archive)) if (!notices.has(name)) writeFileSync(join(fresh, name), bytes, { flag: 'wx' })
    }
    if (leftOut.length === lock.archives.length && existsSync(to)) return leftOut
    rmSync(to, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    renameSync(fresh, to)
  } finally {
    rmSync(fresh, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
  return leftOut
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values: { from, to = HERE, all } } = parseArgs({ options: { from: { type: 'string' }, to: { type: 'string' }, all: { type: 'boolean' } } })
  const lock = readLock()
  const leftOut = await bring({ lock, from: from && resolve(from), to: resolve(to) })
  for (const name of leftOut) console.log(from ? `${name} is not in ${from}, so it is left out.` : `${name} is not published yet, so it is left out.`)
  const brought = lock.archives.length - leftOut.length
  console.log(brought ? `${brought} of ${lock.archives.length} archives are in ${resolve(to)}.` : `Nothing was brought, so ${resolve(to)} is as it was.`)
  if (all && leftOut.length) {
    console.error('The game would have no flights to some of its places, or to any.')
    process.exitCode = 1
  }
}
