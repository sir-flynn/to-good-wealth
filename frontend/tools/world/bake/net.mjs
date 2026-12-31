// The only way the baker reaches the internet: listed hosts, over HTTPS, no more than one request at a time each so often, and
// everything kept on disk so that nothing is asked for twice.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** At most `at` requests under way at once to each host, begun at least `apart` milliseconds after one another. */
export const HOSTS = {
  'gibs.earthdata.nasa.gov': { at: 3, apart: 120 },
  's3.amazonaws.com': { at: 6, apart: 20 },
  'tiles.maps.eox.at': { at: 2, apart: 220 }, // it asks to be spared, and limits those who do not
  'esa-worldcover.s3.eu-central-1.amazonaws.com': { at: 4, apart: 20 },
  'dataforgood-fb-data.s3.amazonaws.com': { at: 4, apart: 20 },
  'overpass-api.de': { at: 1, apart: 8000 },
}
const AGENT = 'map-baker/1.0' // says what it is, and nothing of whose it is
const MOST = 64 * 1024 * 1024
const TRIES = 6

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const queues = new Map()

async function turnAt(host) {
  const { at, apart } = HOSTS[host]
  const queue = queues.get(host) ?? queues.set(host, { busy: 0, next: 0, waiting: [] }).get(host)
  while (queue.busy >= at) await new Promise((resolve) => queue.waiting.push(resolve))
  queue.busy++
  const now = Date.now()
  const start = Math.max(now, queue.next)
  queue.next = start + apart
  if (start > now) await pause(start - now)
  return () => {
    queue.busy--
    queue.waiting.shift()?.()
  }
}

/** Null when the file is not there and `missing` says that is an answer. */
export async function get(address, { ask = fetch, missing = false, wait = 1500, most = MOST, ...options } = {}) {
  const url = new URL(address)
  if (url.protocol !== 'https:' || !HOSTS[url.hostname]) throw new Error(`${url.origin} is not a place the baker may ask`)
  for (let tries = 1; ; tries++) {
    const done = await turnAt(url.hostname)
    let why
    try {
      const answer = await ask(url, { redirect: 'manual', signal: AbortSignal.timeout(180_000), ...options, headers: { 'User-Agent': AGENT, ...options.headers } })
      if (answer.ok) {
        const pieces = []
        let size = 0
        for await (const piece of answer.body) {
          size += piece.length
          if (size > most) throw Object.assign(new Error('is larger than it should be'), { final: true })
          pieces.push(piece)
        }
        return Buffer.concat(pieces)
      }
      await answer.body?.cancel()
      if (missing && answer.status === 404) return null
      why = answer.status // a server that is tired sends a redirect to its front page, 429 or 503
    } catch (error) {
      if (error.final) throw new Error(`${url.href} ${error.message}`)
      why = error.message
    } finally {
      done()
    }
    if (tries >= TRIES) throw new Error(`${url.href} could not be fetched: ${why}`)
    await pause(wait * 2 ** tries)
  }
}

/** A file kept at `path`, made by `make` if it is not there yet. An empty file stands for "there is none". */
export async function kept(path, make) {
  if (!existsSync(path)) {
    const bytes = (await make()) ?? Buffer.alloc(0)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(`${path}.${process.pid}`, bytes) // never half a file under the real name
    renameSync(`${path}.${process.pid}`, path)
    return bytes.length ? bytes : null
  }
  const bytes = readFileSync(path)
  return bytes.length ? bytes : null
}
