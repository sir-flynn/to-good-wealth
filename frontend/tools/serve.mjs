// Builds the page and runs the real server for it, for the tools that need the whole game: smoke.mjs and measure.mjs.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const frontend = fileURLToPath(new URL('..', import.meta.url))
const backend = join(frontend, '../backend')
const PATIENCE = 30_000

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** A folder of the tool's own, which goes when it has finished. */
export function workFolder(name) {
  const path = mkdtempSync(join(tmpdir(), name))
  return { path, remove: () => rmSync(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) }
}

export async function until(check, what, patience = PATIENCE) {
  for (const end = Date.now() + patience; Date.now() < end; await sleep(50)) {
    const found = await check()
    if (found) return found
  }
  throw new Error(`Gave up waiting for ${what}`)
}

const freePort = () => new Promise((resolve) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port } = probe.address()
    probe.close(() => resolve(port))
  })
})

/** Builds the page into a folder in `work` and returns where. `maps` is the folder of the world's maps, in place of the usual one. */
export function buildPage(work, maps) {
  const page = join(work, 'dist')
  execFileSync('node', [join('node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn', '--outDir', page], { cwd: frontend, stdio: 'inherit', env: { ...process.env, ...(maps && { WORLD_DIR: maps }) } })
  return page
}

/** Serves a built page. The tag `smoke` makes a game short. */
export async function startServer({ page, work, tags = '' }) {
  const port = await freePort()
  const program = join(work, `server-${port}${process.platform === 'win32' ? '.exe' : ''}`) // two may run side by side
  execFileSync('go', ['build', '-tags', tags, '-o', program, './cmd/server'], { cwd: backend, stdio: 'inherit' })
  const server = spawn(program, { env: { ...process.env, LISTEN_HOST: '127.0.0.1', PORT: port, STATIC_DIR: page }, stdio: 'ignore' })
  const url = `http://localhost:${port}/`
  const running = () => server.exitCode === null && server.signalCode === null
  /** Windows keeps hold of a program until it has really ended. */
  const stop = async () => {
    if (!running()) return
    const ended = once(server, 'exit')
    if (server.kill()) await ended
  }
  try {
    await until(() => {
      if (!running()) throw new Error('The server ended as it started')
      return fetch(`${url}healthz`).then((r) => r.ok, () => false)
    }, 'the server')
  } catch (error) {
    await stop() // whoever asked for it was never given the means
    throw error
  }
  return { url, stop }
}
