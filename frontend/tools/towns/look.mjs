// Shows the towns of whole games in the real page, to be judged by eye: node tools/towns/look.mjs <folder for pictures>
//   --players 2,6      tables to look at, of 2 or 6
//   --rounds 1,-1      rounds of the game to show, one after the other. The last is -1
//   --level high       how finely to draw: low, medium, high or ultra
//   --size 1440x900    of the window
//   --near             goes close to each town as well, and lowers one block of the first half way and then all the way
//   --wide             the whole bay as well, from its button
//   --leave            leaves the game three times, and says what is on the graphics card after each, for every canvas there has been
//   --change           buys something in the first town while it is seen close to, and says how long until it is there, near and far
//   --lose             takes the graphics card away while a town is held and asked for finely, gives it back, and looks at what comes
//   --bare             without the towns, to compare that with, since the board keeps a little of its own after every game
//   --built            from a page that has been built, under the server's own security policy. It cannot go close to anything
// In an upright window it sees that there are no towns, and then asks for its own.
// It says how long the page itself was kept busy by the towns at a time, which may be 8 ms, how many shaders were made once the game was on, and fails on anything in the console.
// Bots play the games in the Go tests, and the page is handed them as the server would hand them over. It is drawn in software unless MEASURE_ANGLE
// says how, and the page is told that it has a graphics card, for without one there are no towns.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { NAMES } from '../names.mjs'
import { buildPage, frontend, sleep, startServer, until, workFolder } from '../serve.mjs'

const PATIENCE = 180_000
const { MEASURE_ANGLE: angle = 'swiftshader' } = process.env
const { values: { players, rounds, level, size, near, built, bare, leave, wide, change, lose }, positionals: [folder] } = parseArgs({
  allowPositionals: true,
  options: {
    players: { type: 'string', default: '2,6' }, rounds: { type: 'string', default: '1,-1' }, level: { type: 'string', default: 'high' },
    size: { type: 'string', default: '1440x900' }, near: { type: 'boolean' }, built: { type: 'boolean' }, bare: { type: 'boolean' }, leave: { type: 'boolean' }, wide: { type: 'boolean' }, change: { type: 'boolean' }, lose: { type: 'boolean' },
  },
})
assert(folder, 'Name a folder for the pictures')
mkdirSync(folder, { recursive: true })
const [width, height] = size.split('x').map(Number)

/** Before anything of the page runs: a name for the graphics card, and a count of what is on it and of the towns that have been drawn. */
function prepare([quality, bare]) {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true, sky: 'dusk', weather: false }, version: 0 }))
  const card = WebGL2RenderingContext.prototype
  const ask = card.getParameter
  card.getParameter = function (what) { return what === 0x9246 && !bare ? 'A card for looking at towns' : ask.call(this, what) }
  /** By canvas, since the piece picker of the lobby has one of its own, which takes all it had with it when it goes. */
  const kept = window.kept = []
  const own = new WeakMap()
  const countOf = (gl) => {
    if (!own.has(gl)) {
      const count = { canvas: gl.canvas, textures: 0, buffers: 0, programs: 0 }
      own.set(gl, count)
      kept.push(count)
    }
    return own.get(gl)
  }
  window.counts = () => kept.filter(({ textures, buffers, programs }) => textures + buffers + programs)
    .map(({ canvas, ...counts }) => ({ canvas: canvas.isConnected ? 'the board' : `another, ${canvas.width} x ${canvas.height}`, ...counts }))
  for (const [make, drop, what] of [['createTexture', 'deleteTexture', 'textures'], ['createBuffer', 'deleteBuffer', 'buffers'], ['createProgram', 'deleteProgram', 'programs']]) {
    const [making, dropping] = [card[make], card[drop]]
    const alive = new WeakSet()
    card[make] = function () { const made = making.call(this); alive.add(made); countOf(this)[what]++; return made }
    card[drop] = function (thing) { if (thing && alive.delete(thing)) countOf(this)[what]--; return dropping.call(this, thing) }
  }
  const towns = window.towns = { asked: 0, drawn: 0, at: 0, linked: [] }
  const link = card.linkProgram
  card.linkProgram = function (program) {
    if (this.canvas.isConnected) towns.linked.push(/uSunk/.test(this.getAttachedShaders(program).map((shader) => this.getShaderSource(shader)).join('')) ? 'town' : 'other')
    return link.call(this, program)
  }
  const Usual = window.Worker
  window.Worker = class extends Usual {
    constructor(...of) { super(...of); this.addEventListener('message', ({ data }) => { if (data?.drawn) { towns.drawn++; towns.at = performance.now(); dispatchEvent(new Event('town-drawn')) } }) }
    postMessage(message, ...rest) { if (message?.town) towns.asked++; super.postMessage(message, ...rest) }
  }
}

const work = workFolder('towns-look-')
let server
let browser
const problems = []
const wrong = (text) => { if (!problems.includes(text)) problems.push(text) }

/** The longest the page spent on end in the towns' own code and in what that called, and what most of it was. */
function longest({ nodes, samples, timeDeltas }) {
  const theirs = new Set()
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const mark = (node, within) => {
    const own = within || node.callFrame.url.includes('/src/scene/town/')
    if (own) theirs.add(node.id)
    for (const child of node.children ?? []) mark(byId.get(child), own)
  }
  mark(nodes[0], false)
  let most = { ms: 0, by: new Map() }
  let now = { ms: 0, by: new Map() }
  samples.forEach((id, i) => {
    if (!theirs.has(id)) now = { ms: 0, by: new Map() }
    else {
      const [ms, { functionName, url }] = [(timeDeltas[i + 1] ?? 0) / 1000, byId.get(id).callFrame]
      const what = `${functionName || 'a function'} in ${url.split('/').at(-1).split('?')[0] || 'the browser'}`
      now.ms += ms
      now.by.set(what, (now.by.get(what) ?? 0) + ms)
    }
    if (now.ms > most.ms) most = now
  })
  const parts = [...most.by].sort(([, a], [, b]) => b - a).slice(0, 4).map(([what, ms]) => `${what} ${ms.toFixed(1)}`)
  return `${most.ms.toFixed(1)} ms at a time: ${parts.join(', ')}`
}
const lobby = (state) => ({ ...state, phase: 'lobby', players: state.players.map(({ street: _, ...player }) => player) })

/** A page that is sitting at the table, and how to bring in another round. */
async function sitDown(url, states) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 768, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  page.on('pageerror', (error) => wrong(error.message))
  // after the card has been lost the board lets go of what was on it, towns or none, and the browser says so
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !(lose && /object does not belong to this context/.test(message.text())) && !/GPU stall|GL Driver|THREE.Clock|KHR_parallel/.test(message.text())) wrong(message.text().replace(/0x\w+/, '').slice(0, 400)) })
  await page.addInitScript(prepare, [level, bare])
  let send
  await page.routeWebSocket(/\/ws/, (socket) => {
    send = (state) => socket.send(JSON.stringify({ type: 'state', state }))
    socket.onMessage((text) => {
      if (!/"(create|rejoin)"/.test(text)) return
      socket.send(JSON.stringify({ type: 'joined', code: 'SIMS', playerId: 'p0', token: 'look' }))
      send(lobby(states[0]))
    })
  })
  await page.goto(url)
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await page.getByRole('button', { name: NAMES.create }).click()
  await page.getByRole('button', { name: NAMES.start }).waitFor()
  // a lobby lasts longer than this for people, but here each picture of it takes long
  await sleep(4000)
  if (!bare && width >= height) await until(() => page.evaluate(() => window.towns.linked.filter((what) => what === 'town').length >= 3), 'the shaders of the towns', PATIENCE).then(() => sleep(8000))
  /** Waits until every town that has been asked for is there. */
  const settled = async () => {
    await sleep(2500)
    if (bare) return sleep(12_000)
    await until(() => page.evaluate(() => window.towns.asked > 0 && window.towns.drawn === window.towns.asked && performance.now() - window.towns.at > 6000), 'the towns', PATIENCE)
  }
  return { page, context, settled, show: (state) => send(state) }
}

async function look(url, count) {
  const states = JSON.parse(readFileSync(join(work.path, `${count}.json`), 'utf8'))
  const { page, context, settled, show } = await sitDown(url, states)
  const profiler = built ? null : await context.newCDPSession(page)
  if (profiler) {
    await page.evaluate(() => import('/tools/towns/stage/peek.ts'))
    await profiler.send('Profiler.enable')
    await profiler.send('Profiler.setSamplingInterval', { interval: 200 })
    await profiler.send('Profiler.start')
  }
  const picture = async (name) => { await page.screenshot({ path: join(folder, `${name}.jpg`), type: 'jpeg', quality: 88 }); console.log(name) }
  const made = await page.evaluate(() => window.towns.linked.length)
  for (const round of rounds.split(',').map(Number)) {
    const asked = await page.evaluate(() => window.towns.asked)
    show(states.at(round))
    if (height > width && !bare && !asked) {
      await sleep(8000)
      assert.equal(await page.evaluate(() => window.towns.asked), 0, 'An upright window begins no towns by itself')
      await picture(`${count}-players-before-any`)
      await page.getByRole('button', { name: NAMES.lookRoundHere }).click()
      await page.getByRole('button', { name: NAMES.yourTownExactly, exact: true }).click()
      await picture(`${count}-players-on-its-way`)
    }
    await settled()
    console.log(`${count} players, round ${round}: ${await page.evaluate(() => window.towns.asked) - asked} drawings`)
    await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}`)
    if (wide) {
      const press = (name) => page.getByRole('button', { name }).evaluate((button) => button.click())
      if (height > width) await press(NAMES.lookRoundHere)
      await press(NAMES.seeBay)
      await sleep(6000)
      await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}-wide`)
      await press(NAMES.backToBoard)
    }
    if (!near || built) continue
    for (const [i, id] of (await page.evaluate(() => window.peek.towns())).entries()) {
      await page.evaluate(([who, first]) => window.peek.goTo(who, first), [id, i === 0])
      await until(() => page.evaluate((who) => window.peek.isNear(who), id), 'the near form', PATIENCE)
      await sleep(3000)
      await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}-near-${i}`)
      if (i > 0) continue
      await page.evaluate((who) => window.peek.sink(who), id)
      await sleep(3000)
      await picture(`${count}-players-${round < 0 ? 'late' : `round-${round}`}-near-${i}-sunk`)
    }
    await page.evaluate(() => window.peek.goHome())
  }
  if (change && !built) {
    const id = await page.evaluate(() => window.peek.towns()[0])
    await page.evaluate((who) => window.peek.goTo(who, false), id)
    await until(() => page.evaluate((who) => window.peek.isNear(who), id), 'the near form', PATIENCE)
    await settled()
    const now = structuredClone(states.at(-1))
    const { holdings } = now.players.find((player) => player.id === id)
    const last = holdings.findLastIndex(({ plot }) => plot !== undefined)
    await page.evaluate((who) => window.peek.timeNext(who), id)
    holdings.splice(last, 1)
    show(now)
    await until(() => page.evaluate(() => window.peek.timed().filter((time) => time.startsWith('drawn')).length >= 2 && window.peek.timed().some((time) => time.startsWith('shown'))), 'both forms', PATIENCE)
    console.log(`${count} players: a change is there after`, ...await page.evaluate(() => window.peek.timed()))
    await page.evaluate(() => window.peek.goHome())
    show(states.at(-1))
    await settled()
  }
  if (lose && !built && bare) {
    await page.evaluate(() => window.peek.lose())
    await sleep(3000)
    await page.evaluate(() => window.peek.giveBack())
    await sleep(12_000)
  } else if (lose && !built) {
    const [held, asked] = await page.evaluate(() => window.peek.towns())
    await page.evaluate(([one, other]) => window.peek.holdOn(one, other), [held, asked])
    await until(() => page.evaluate((who) => window.peek.isNear(who), asked), 'the near form', PATIENCE)
    await page.evaluate(() => window.peek.lose())
    await sleep(3000)
    assert.deepEqual(await page.evaluate(() => window.peek.shown()), [], 'Nothing can be seen without a graphics card')
    await page.evaluate(() => window.peek.giveBack())
    await until(() => page.evaluate((who) => window.peek.isNear(who) && window.peek.shown().length === window.peek.towns().length, asked), 'the towns after the graphics card came back', PATIENCE)
    await settled()
    await picture(`${count}-players-card-back`)
    console.log(`${count} players: the graphics card went and came back, and so did the towns, the hold and the near form`)
    await page.evaluate(() => window.peek.letGo())
  }
  if (profiler) console.log(`${count} players: the page was busy with its towns for at most ${longest((await profiler.send('Profiler.stop')).profile)}`)
  const late = (await page.evaluate(() => window.towns.linked)).slice(made)
  console.log(`${count} players: ${late.length} shaders were made once the game was on, ${late.filter((what) => what === 'town').length} of them of the towns`)
  if (leave) {
    // what the board keeps for the life of the page is there after two games, so the third can say what the towns leave behind
    const left = []
    for (const game of [1, 2, 3]) {
      if (game > 1) {
        for (const round of rounds.split(',').map(Number)) {
          show(states.at(round))
          await settled()
        }
      }
      show(lobby(states[0]))
      await sleep(3000)
      left.push(await page.evaluate(() => window.counts()))
    }
    left.forEach((canvases, i) => console.log(`${count} players: on the graphics card after game ${i + 1}`, ...canvases))
  }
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
