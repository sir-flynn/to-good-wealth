// The only way the baker reaches the internet: listed hosts, over HTTPS, no more than one request at a time each so often, and
// everything kept on disk so that nothing is asked for twice.
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { once } from 'node:events'
import { allowed as mayUse } from '../refused.mjs'

/** At most `at` requests under way at once to each host, begun at least `apart` milliseconds after one another. */
export const HOSTS = {
  'gibs.earthdata.nasa.gov': { at: 3, apart: 120 },
  's3.amazonaws.com': { at: 6, apart: 20 },
  'tiles.maps.eox.at': { at: 2, apart: 220 }, // it asks to be spared, and limits those who do not
  'esa-worldcover.s3.eu-central-1.amazonaws.com': { at: 4, apart: 20 },
  'dataforgood-fb-data.s3.amazonaws.com': { at: 4, apart: 20 },
  'download.geofabrik.de': { at: 1, apart: 3000 },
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

/** Every address goes through here before anything is asked: each first one, each it is sent on to, and that of a sum. */
function allowed(address, from) {
  const url = mayUse(new URL(address, from))
  if (url.protocol !== 'https:' || !HOSTS[url.hostname] || (from && url.hostname !== new URL(from).hostname)) throw new Error(`${url.origin} is not a place the baker may ask`)
  return url
}

/** The bytes of a file, or with `heads` only what its server says of it. Null when the file is not there and `missing` says that is an answer. */
export async function get(address, { ask = fetch, missing = false, heads = false, wait = 1500, most = MOST, ...options } = {}) {
  const url = allowed(address)
  for (let tries = 1; ; tries++) {
    const done = await turnAt(url.hostname)
    let why
    try {
      const answer = await ask(url, { redirect: 'manual', signal: AbortSignal.timeout(180_000), ...options, headers: { 'User-Agent': AGENT, ...options.headers } })
      if (answer.ok) {
        if (options.headers?.Range && answer.status !== 206) throw Object.assign(new Error('gave something else than the part asked for'), { final: true })
        if (heads) {
          await answer.body?.cancel()
          return answer.headers
        }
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

/**
 * A large file, written to disk as it comes and kept only if it matches the sum its publisher gives for it. It may be sent on,
 * to the same host. Gives back the address it really came from, which says of which
 * day it is, and a sum of our own: theirs comes from the same server, so it shows damage but not deceit.
 * Nothing may stand still for longer than `stall` milliseconds.
 */
export async function bringLarge(address, path, { ask = fetch, most, stall = 60_000 }) {
  let url = allowed(address)
  const done = await turnAt(url.hostname)
  const half = `${path}.half`
  let file
  try {
    const stop = new AbortController()
    /** Waits for the next thing to come, but not for ever. */
    const soon = async (promise) => {
      let timer
      const never = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${url.href} has stopped coming`)), stall) })
      try {
        return await Promise.race([promise, never])
      } catch (error) {
        stop.abort()
        throw error
      } finally {
        clearTimeout(timer)
      }
    }
    const go = (to) => soon(ask(to, { redirect: 'manual', signal: stop.signal, headers: { 'User-Agent': AGENT } }))
    let answer = await go(url)
    for (let hops = 0; hops < 3 && answer.status >= 300 && answer.status < 400; hops++) {
      await answer.body?.cancel()
      url = allowed(answer.headers.get('location'), url)
      answer = await go(url)
    }
    if (!answer.ok) throw new Error(`${url.href} could not be fetched: ${answer.status}`)
    mkdirSync(dirname(path), { recursive: true })
    file = createWriteStream(half)
    const [sum, own] = ['md5', 'sha256'].map((kind) => createHash(kind))
    let size = 0
    const pieces = answer.body[Symbol.asyncIterator]()
    for (let next = await soon(pieces.next()); !next.done; next = await soon(pieces.next())) {
      const piece = next.value
      size += piece.length
      if (size > most) throw new Error(`${url.href} is larger than it should be`)
      sum.update(piece)
      own.update(piece)
      if (!file.write(piece)) await once(file, 'drain')
    }
    file.end()
    await once(file, 'close')
    const told = await soon((await go(allowed(`${url.href}.md5`, url))).text())
    if (told.trim().split(/\s+/)[0] !== sum.digest('hex')) throw new Error(`${url.href} does not match its sum`)
    renameSync(half, path)
    return { from: url.href, sha256: own.digest('hex') }
  } finally {
    if (file && !file.closed) await once(file.destroy(), 'close')
    rmSync(half, { force: true })
    done()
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
