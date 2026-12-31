// Shows the towns of whole games in the real page, to be judged by eye: node tools/towns/look.mjs <folder for pictures>
//   --players 2,6      tables to look at, of 2 or 6
//   --rounds 1,-1      rounds of the game to show, one after the other. The last is -1
//   --level high       how finely to draw: low, medium, high or ultra
//   --size 1440x900    of the window
//   --near             goes close to each town as well, and lowers one block of the first half way
//   --built            from a page that has been built, under the server's own security policy. It cannot go close to anything
// It says how long the page itself was kept busy by the towns, and what they left on the graphics card once the game had been left. It fails on
// anything in the console.
// Bots play the games in the Go tests, and the page is handed them as the server would hand them over. It is drawn in software unless MEASURE_ANGLE
// says how, and the page is told that it has a graphics card, for without one there are no towns.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { buildPage, frontend, sleep, startServer, until, workFolder } from '../serve.mjs'

const PATIENCE = 180_000
const { MEASURE_ANGLE: angle = 'swiftshader' } = process.env
const { values: { players, rounds, level, size, near, built }, positionals: [folder] } = parseArgs({
  allowPositionals: true,
  options: {
    players: { type: 'string', default: '2,6' }, rounds: { type: 'string', default: '1,-1' }, level: { type: 'string', default: 'high' },
    size: { type: 'string', default: '1440x900' }, near: { type: 'boolean' }, built: { type: 'boolean' },
  },
})
assert(folder, 'Name a folder for the pictures')
mkdirSync(folder, { recursive: true })
const [width, height] = size.split('x').map(Number)

/** Before anything of the page runs: a name for the graphics card, and a count of what is on it and of the towns that have been drawn. */
function prepare(quality) {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true, sky: 'dusk', weather: false }, version: 0 }))
  const card = WebGL2RenderingContext.prototype
  const ask = card.getParameter
  card.getParameter = function (what) { return what === 0x9246 ? 'A card for looking at towns' : ask.call(this, what) }
  const kept = window.kept = { textures: 0, buffers: 0, programs: 0 }
  for (const [make, drop, what] of [['createTexture', 'deleteTexture', 'textures'], ['createBuffer', 'deleteBuffer', 'buffers'], ['createProgram', 'deleteProgram', 'programs']]) {
    const [making, dropping] = [card[make], card[drop]]
    const alive = new WeakSet()
    card[make] = function () { const made = making.call(this); alive.add(made); kept[what]++; return made }
    card[drop] = function (thing) { if (thing && alive.delete(thing)) kept[what]--; return dropping.call(this, thing) }
  }
  const towns = window.towns = { asked: 0, drawn: 0, at: 0 }
  const Usual = window.Worker
  window.Worker = class extends Usual {
    constructor(...of) { super(...of); this.addEventListener('message', ({ data }) => { if (data?.drawn) { towns.drawn++; towns.at = performance.now() } }) }
    postMessage(message, ...rest) { if (message?.town) towns.asked++; super.postMessage(message, ...rest) }
  }
}

const work = workFolder('towns-look-')
let server
let browser
const problems = []

/** A page that is sitting at the table, and how to bring in another round. */
async function sitDown(url, states) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 768, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/GPU stall|GL Driver/.test(message.text())) problems.push(message.text().slice(0, 400)) })
  await page.addInitScript(prepare, level)
  let send
  await page.routeWebSocket(/\/ws/, (socket) => {
    send = (state) => socket.send(JSON.stringify({ type: 'state', state }))
    socket.onMessage((text) => {
      if (!/"(create|rejoin)"/.test(text)) return
      socket.send(JSON.stringify({ type: 'joined', code: 'SIMS', playerId: 'p0', token: 'look' }))
      send({ ...states[0], phase: 'lobby', players: states[0].players.map(({ street: _, ...player }) => player) })
    })
  })
  await page.goto(url)
  await page.getByLabel('Your name').fill('Ada')
  await page.getByRole('button', { name: 'Create a game' }).click()
  await page.getByRole('button', { name: 'Start the game' }).waitFor()
  await sleep(4000)
  const before = await page.evaluate(() => ({ ...window.kept }))
  /** Waits until every town that has been asked for is there. */
  const settled = async () => {
    await sleep(2500)
    await until(() => page.evaluate(() => window.towns.asked > 0 && window.towns.drawn === window.towns.asked && performance.now() - window.towns.at > 6000), 'the towns', PATIENCE)
  }
  return { page, context, before, settled, show: (state) => send(state) }
}

async function look(url, count) {
  const states = JSON.parse(readFileSync(join(work.path, `${count}.json`), 'utf8'))
  const { page, context, before, settled, show } = await sitDown(url, states)
  if (!built) await page.evaluate(() => import('/tools/towns/stage/peek.ts'))
  const picture = async (name) => { await page.screenshot({ path: join(folder, `${name}.jpg`), type: 'jpeg', quality: 88 }); console.log(name) }
  for (const round of rounds.split(',').map(Number)) {
    const asked = await page.evaluate(() => window.towns.asked)
    show(states.at(round))
    await settled()
    console.log(`${count} players, round ${round}: ${await page.evaluate(() => window.towns.asked) - asked} drawings`)
    await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}`)
    if (!near || built) continue
    for (const [i, id] of (await page.evaluate(() => window.peek.towns())).entries()) {
      await page.evaluate(([who, first]) => window.peek.goTo(who, first), [id, i === 0])
      await settled()
      await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}-near-${i}`)
    }
    await page.evaluate(() => window.peek.goHome())
  }
  if (!built) console.log('The page was busy with them for at most', await page.evaluate(() => window.peek.busy()))
  const [first] = states
  show({ ...first, phase: 'lobby', players: first.players.map(({ street: _, ...player }) => player) })
  await sleep(4000)
  console.log('On the graphics card before the game', before, 'and after it', await page.evaluate(() => window.kept))
  await context.close()
}

try {
  execFileSync('go', ['test', './internal/game', '-count=1', '-run', 'TownsStates'], { cwd: join(frontend, '../backend'), stdio: 'inherit', env: { ...process.env, TOWNS_STATES: work.path } })
  let url
  if (built) {
    server = await startServer({ page: buildPage(work.path), work: work.path })
    url = server.url
  } else {
    const vite = await createServer({ root: frontend, logLevel: 'error', cacheDir: join(work.path, 'cache'), server: { host: '127.0.0.1', port: 0, hmr: false, ws: false }, optimizeDeps: { entries: ['index.html', 'tools/towns/stage/peek.ts'] } })
    await vite.listen()
    server = { stop: () => vite.close() }
    url = vite.resolvedUrls.local[0]
  }
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  for (const count of players.split(',').map(Number)) await look(url, count)
  assert.deepEqual(problems, [], 'The console')
} finally {
  if (problems.length) console.error(problems)
  await browser?.close()
  await server?.stop()
  work.remove()
}
