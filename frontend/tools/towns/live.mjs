// Shows what happens in the towns in the real page, one moment after another, to be judged by eye: node tools/towns/live.mjs <folder for pictures>
//   --story small,tall   what happens; see STORIES. All of them if it is left out
//   --level high         how finely to draw: low, medium, high or ultra
//   --size 1366x768      of the window
//   --at 0.5,1.5,3       seconds after it happens at which to take a picture
//   --card               shows a card that is still to be answered first, as `card` among the pictures
//   --visit              asks to go and look, once it is over, and looks round and comes back with the keyboard alone
//   --still              for somebody who has asked for less motion
//   --name Ada           what the player is called
// The page's clock goes only as far as each picture needs, so it shows what a quick machine would show at that moment, however slowly it is drawn here.
// It says nothing about smoothness. It fails on anything in the console. MEASURE_ANGLE says how to draw, as for look.mjs, and TOWNS_CHROMIUM names
// a browser that is already here, in place of Playwright's own.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { NAMES } from '../names.mjs'
import { frontend, sleep, until, workFolder } from '../serve.mjs'

const PATIENCE = 120_000
/** Milliseconds of the page's clock from one picture to the next. */
const STEP = 100

const thing = (id, plot, name, sort, more = {}) => ({ id, kind: 'property', class: sort, name, price: 60_000, mortgage: 50_000, cashflow: 200, qty: 1, plot, ...more })
const HUT = thing('h', 0, 'Studio flat', 'flat')
const CARAVAN = thing('c', 1, 'Static caravan', 'holiday let')
const TERRACE = thing('t', 2, 'Three terraces in a row', 'terrace')
const HALLS = thing('u', 4, 'Halls by the university', 'student house')
const FLAT = thing('new', 3, 'Studio flat', 'flat')
const GARAGES = thing('new', 3, 'Thirty garages behind a square', 'self storage')
const buys = (playerId, { id, plot }) => ({ kind: 'deal-bought', playerId, holdingId: id, plot, shot: 1 })
const sells = (playerId, { id, plot }) => ({ kind: 'sold', playerId, holdingId: id, plot, shot: 3 })

/** What the player and the bot have, before and after, and what the server says of it. */
const STORIES = {
  small: { was: [[HUT, CARAVAN], []], is: [[HUT, CARAVAN, FLAT], []], said: [buys('p0', FLAT)] },
  tall: { was: [[HUT], []], is: [[HUT, { ...HALLS, level: 2, id: 'new' }], []], said: [buys('p0', { ...HALLS, id: 'new' })] },
  rank: { was: [[HUT, HALLS], []], is: [[HUT, HALLS, GARAGES], []], said: [buys('p0', GARAGES)] },
  two: { was: [[HUT], [CARAVAN]], is: [[HUT, FLAT], [CARAVAN, { ...GARAGES, id: 'theirs' }]], said: [buys('p0', FLAT), buys('p1', { ...GARAGES, id: 'theirs' })] },
  swap: { was: [[HUT, TERRACE], []], is: [[HUT, FLAT], []], said: [sells('p0', TERRACE), buys('p0', FLAT)] },
  grown: { was: [[HUT, TERRACE], []], is: [[HUT, { ...TERRACE, level: 1 }], []], said: [{ ...buys('p0', TERRACE), kind: 'works-done' }] },
  sale: { was: [[HUT, TERRACE], []], is: [[HUT], []], said: [sells('p0', TERRACE)] },
}

const { values: { story, level, size, at, still, name, card, visit }, positionals: [folder] } = parseArgs({
  allowPositionals: true,
  options: {
    story: { type: 'string', default: Object.keys(STORIES).join() }, level: { type: 'string', default: 'high' }, size: { type: 'string', default: '1366x768' },
    at: { type: 'string', default: '0.5,1.5,2.5,4' }, still: { type: 'boolean' }, card: { type: 'boolean' }, visit: { type: 'boolean' }, name: { type: 'string', default: 'Ada' },
  },
})
assert(folder, 'Name a folder for the pictures')
mkdirSync(folder, { recursive: true })
const [width, height] = size.split('x').map(Number)
const moments = at.split(',').map(Number)
const problems = new Set()

/** Before anything of the page runs: a name for the graphics card, without which there are no towns, and a count of what the worker has drawn. */
function prepare([quality, reducedMotion]) {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true, sky: 'dusk', weather: false, reducedMotion }, version: 0 }))
  const card = WebGL2RenderingContext.prototype
  const ask = card.getParameter
  card.getParameter = function (what) { return what === 0x9246 ? 'A card for looking at towns' : ask.call(this, what) }
  const towns = window.towns = { asked: 0, drawn: 0 }
  const Usual = window.Worker
  window.Worker = class extends Usual {
    constructor(...of) { super(...of); this.addEventListener('message', ({ data }) => { if (data?.drawn) towns.drawn++ }) }
    postMessage(message, ...rest) { if (message?.town) towns.asked++; super.postMessage(message, ...rest) }
  }
}

async function tell(browser, url, base, which) {
  const began = performance.now()
  const took = (what) => console.log(`${which}: ${what} after ${((performance.now() - began) / 1000).toFixed(0)} s`)
  const { was, is, said } = STORIES[which]
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 960, reducedMotion: still ? 'reduce' : 'no-preference' })
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  page.on('pageerror', (error) => problems.add(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/GPU stall|GL Driver|THREE.Clock|KHR_parallel/.test(message.text())) problems.add(message.text().replace(/0x\w+/, '').slice(0, 400)) })
  await page.addInitScript(prepare, [level, Boolean(still)])
  await page.clock.install()
  const table = (owned, more) => ({ ...base, happenings: [], card: null, waiting: [], deadline: 0, ...more, players: base.players.map((player, i) => ({ ...player, name: i ? player.name : name, holdings: owned[i] ?? [] })) })
  const news = (taken) => ({ phase: 'card', turnId: 'p0', waiting: ['p0'], card: { id: 'deal', kind: 'property', class: 'flat', title: 'For sale', body: 'A thing with a building.', price: 60_000, mortgage: 50_000, cashflow: 200, taken } })
  let send
  await page.routeWebSocket(/\/ws/, (socket) => {
    send = (state) => socket.send(JSON.stringify({ type: 'state', state }))
    socket.onMessage((text) => {
      if (!/"(create|rejoin)"/.test(text)) return
      socket.send(JSON.stringify({ type: 'joined', code: base.code, playerId: 'p0', token: 'live' }))
      send({ ...table(was), phase: 'lobby', players: base.players.map(({ street: _, ...player }) => player) })
    })
  })
  await page.goto(url)
  await page.getByLabel(NAMES.yourName).fill(name)
  await page.getByRole('button', { name: NAMES.create }).click()
  await page.getByRole('button', { name: NAMES.start }).waitFor()
  took('the lobby')
  send(table(was, news(false)))
  const drawn = () => page.evaluate(() => window.towns.asked > 0 && window.towns.drawn === window.towns.asked)
  if (height > width) { // an upright window has no towns until somebody wants to see them
    await page.getByRole('button', { name: NAMES.lookRoundHere }).click()
    await page.getByRole('button', { name: NAMES.seeBay }).click()
    await sleep(1000)
    await page.getByRole('button', { name: NAMES.backToBoard }).click()
  }
  await until(drawn, 'the towns', PATIENCE)
  await sleep(4000)
  await until(drawn, 'the towns', PATIENCE)
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 10_000))
  const picture = (what) => page.screenshot({ path: join(folder, `${which}-${level}-${width}-${what}.jpg`), type: 'jpeg', quality: 88 })
  const pass = async (ms) => { for (let gone = 0; gone < ms; gone += STEP) await page.clock.fastForward(STEP) }
  if (card) {
    await pass(500)
    await picture('card')
  }
  const more = said.map((each, i) => ({ seq: 1000 + i, ...each }))
  send(table(is, { ...news(true), happenings: more }))
  took('the towns')
  let now = 0
  for (const moment of moments) {
    for (; now < moment * 1000 - 1; now += STEP) {
      await page.clock.fastForward(STEP) // one picture, however many a quick machine would have drawn
      if (!await drawn()) await until(drawn, 'the town', PATIENCE) // the worker goes by a clock of its own
    }
    await picture(moment)
  }
  took('the last picture')
  if (visit) {
    send(table(is, { turnId: 'p1', turnNo: base.turnNo + 1 }))
    await pass(1500)
    const focus = () => page.evaluate(() => document.activeElement?.textContent)
    if (height > width) await page.getByRole('button', { name: NAMES.lookRoundHere }).click()
    const button = page.locator('#town-bar button').filter({ hasText: NAMES.toTown })
    await button.focus()
    await page.keyboard.press('Enter')
    await pass(2500)
    console.log(`${which}: after Enter the keyboard is on "${await focus()}"`)
    await picture('visit')
    await page.keyboard.down('ArrowRight')
    await pass(1000)
    await page.keyboard.up('ArrowRight')
    await picture('round')
    await page.keyboard.press('Enter')
    await pass(1000)
    console.log(`${which}: and after another on "${await focus()}"`)
    await picture('back')
  }
  console.log(which, await page.locator('#town-bar').innerText().catch(() => 'no bar'))
  await context.close()
}

const work = workFolder('towns-live-')
let vite
let browser
try {
  execFileSync('go', ['test', './internal/game', '-count=1', '-run', 'TownsStates'], { cwd: join(frontend, '../backend'), stdio: 'inherit', env: { ...process.env, TOWNS_STATES: work.path } })
  const base = JSON.parse(readFileSync(join(work.path, '2.json'), 'utf8'))[3]
  vite = await createServer({ root: frontend, logLevel: 'error', cacheDir: join(work.path, 'cache'), server: { host: '127.0.0.1', port: 0, hmr: false, ws: false }, optimizeDeps: { entries: ['index.html'] } })
  await vite.listen()
  browser = await chromium.launch({ executablePath: process.env.TOWNS_CHROMIUM, args: [`--use-angle=${process.env.MEASURE_ANGLE ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  for (const which of story.split(',')) await tell(browser, vite.resolvedUrls.local[0], base, which)
  assert.deepEqual([...problems], [], 'The console')
} finally {
  if (problems.size) console.error([...problems])
  await browser?.close()
  await vite?.close()
  work.remove()
}
