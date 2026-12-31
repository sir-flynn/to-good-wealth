// Builds this version, runs its server on this computer alone and opens it in the usual browser, until Ctrl+C: node tools/try.mjs
// It can be started from any folder. Nobody else can reach it. --quiet leaves the browser alone and only says the address.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { buildPage, frontend, startServer, workFolder } from './serve.mjs'

const OPENERS = { win32: ['explorer.exe'], darwin: ['open'] }

const folder = join(frontend, '.world')
const maps = existsSync(folder) && readdirSync(folder).some((name) => name.endsWith('.bin'))
console.log(`Making the game ready, which takes about a minute.${maps ? '' : ' There are no maps in frontend/.world, so there is nowhere to fly to.'}`)
const work = workFolder('tgw-try-')
let server
try {
  server = await startServer({ page: buildPage(work.path), work: work.path })
} catch (error) {
  work.remove()
  throw error
}
console.log(`\nThe game is at ${server.url}\nLeave this window open while you play. Press Ctrl+C here to stop.`)
if (!process.argv.includes('--quiet')) {
  const [opener] = OPENERS[process.platform] ?? ['xdg-open']
  spawn(opener, [server.url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref() // the address is there to be typed
}
let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  await server.stop()
  work.remove()
  process.exit(0)
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(signal, stop)
