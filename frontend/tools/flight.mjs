// Flies from a real game to Gleneagles, or another place, and home again, in a real browser with this machine's own graphics card: npm run world:flight
//   --page <folder>   a built page. Without it the page is built first, with the maps in .world
//   --level high      how finely to draw: low, medium, high or ultra
//   --place "Aqualot"  which place, by the name the list gives it, and with semicolons several, one after another
//   --stills <folder> saves what is seen on the way out, there and on the way home
//   --trips 10        how often to go there and back; what the page keeps on the graphics card may not grow. With several places, each is
//                     held to its own, which takes two rounds of them and a trip more
//   --times           says how long the pictures took. The numbers mean something only when nothing else is running
//   --loss            takes the graphics card away in each part of the way to every place named, which has to end at a board that can be played
// It fails on anything in the console, anything the security policy stops, and anything asked of another host. MEASURE_ANGLE is as for measure.mjs.
import assert from 'node:assert/strict'
import { platform } from 'node:os'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { watchKept } from './measure/kept.mjs'
import { summary } from './measure/spread.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'

const PATIENCE = 180_000
/** Shares of the way there at which the card is taken away: over the board, at each join, over the country, and at the place. */
const LOST_AT = [0.1, 0.3, 0.38, 0.6, 0.74, 1]
const WAY_MS = 8000
const { MEASURE_ANGLE: angle = platform() === 'win32' ? 'd3d11' : platform() === 'darwin' ? 'metal' : 'gl-egl' } = process.env
const { values: { page: built, level, place, stills, trips, times, loss } } = parseArgs({
  options: { page: { type: 'string' }, level: { type: 'string', default: 'high' }, place: { type: 'string', default: 'Gleneagles' }, stills: { type: 'string' }, trips: { type: 'string', default: '10' }, times: { type: 'boolean' }, loss: { type: 'boolean' } },
})

const places = place.split(';')
const left = watchKept(places)
if (!loss && !stills && !times) assert(Number(trips) >= left.least, `With fewer than ${left.least} trips nothing is compared`)

/** Counts what is on the graphics card, and how long each picture takes. */
function watch(quality) {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true }, version: 0 }))
  const kept = window.kept = { textures: 0, buffers: 0, programs: 0, targets: 0 }
  const card = WebGL2RenderingContext.prototype
  for (const [make, drop, what] of [['createTexture', 'deleteTexture', 'textures'], ['createBuffer', 'deleteBuffer', 'buffers'], ['createProgram', 'deleteProgram', 'programs'], ['createFramebuffer', 'deleteFramebuffer', 'targets']]) {
    const [making, dropping] = [card[make], card[drop]]
    card[make] = function () { kept[what]++; return making.call(this) }
    card[drop] = function (thing) { if (thing) kept[what]--; return dropping.call(this, thing) }
  }
  window.broken = []
  document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => window.broken.push(`${violatedDirective}: ${blockedURI}`))
  window.pictures = []
  let last = 0
  const fence = card.fenceSync // made once for each picture of a journey, so that they do not pile up: see src/scene/pace/backlog.ts
  card.fenceSync = function (...how) {
    const now = performance.now()
    if (last) window.pictures.push(now - last)
    last = now
    return fence.apply(this, how)
  }
}

const button = (tab, name) => tab.getByRole('button', { name })
const says = (tab, words) => tab.getByRole('status').filter({ hasText: words }).first().waitFor({ timeout: PATIENCE })

async function sitDown(browser, url) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const [problems, asked] = [[], []]
  context.on('request', (request) => { if (!/^(blob|data):/.test(request.url())) asked.push(request.url()) })
  const tab = await context.newPage()
  tab.setDefaultTimeout(PATIENCE)
  tab.on('pageerror', (error) => problems.push(error.message))
  tab.on('console', (message) => { if (message.type() === 'error' || /could not be made|Taken off/.test(message.text())) problems.push(message.text().slice(0, 400)) })
  await tab.addInitScript(watch, level)
  await tab.goto(url)
  await tab.getByLabel('Your name').fill('Ada')
  await button(tab, 'Create a game').click()
  await button(tab, 'Add a bot').click()
  await button(tab, 'Start the game').click()
  await tab.getByRole('region', { name: /move$/ }).waitFor()
  return { context, tab, problems, asked }
}

/** By the keyboard, as somebody would who cannot press the globe. */
async function setOff(tab, to = places[0]) {
  const door = button(tab, 'Look round the world')
  await door.waitFor({ state: 'attached' })
  await door.focus()
  await tab.keyboard.press('Enter')
  await tab.getByRole('button', { name: `Fly there, to ${to}`, exact: true }).click()
  await says(tab, /^Flying to/)
}

const pictures = (tab) => tab.evaluate(() => window.pictures.splice(0))
function tell(what, gaps) {
  const inOrder = gaps.toSorted((a, b) => a - b)
  console.log(`  ${what}: ${gaps.length} pictures, ${summary(gaps).middle.toFixed(1)} ms in the middle, ${inOrder[Math.floor(gaps.length * 0.95)].toFixed(1)} ms at the slowest twentieth, ${Math.round(inOrder.at(-1))} ms at worst`)
}

/** Takes pictures until it is told to stop, some of the way out and home. */
function film(tab, name) {
  if (!stills) return async () => {}
  let on = true
  const done = (async () => {
    for (let i = 0; on; i++) {
      writeFileSync(join(resolve(stills), `${name}-${String(i).padStart(2, '0')}.jpg`), await tab.screenshot({ type: 'jpeg', quality: 85 }))
      await sleep(450)
    }
  })()
  return async () => { on = false; await done }
}

async function thereAndBack(tab, to) {
  const from = Date.now()
  await setOff(tab, to)
  console.log(`  ${to}: under way ${Date.now() - from} ms after it was chosen`)
  await pictures(tab)
  const name = to.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const enough = film(tab, `${level}-${name}-out`)
  await button(tab, 'Back to the board').and(tab.locator('.button-primary')).waitFor({ timeout: PATIENCE })
  await enough()
  const out = await pictures(tab)
  await sleep(1500)
  if (stills) writeFileSync(join(resolve(stills), `${level}-${name}-there.jpg`), await tab.screenshot({ type: 'jpeg', quality: 90 }))
  await button(tab, 'Back to the board').click()
  await pictures(tab)
  await button(tab, 'Look round the world').waitFor({ state: 'attached' })
  return { out, home: await pictures(tab) }
}

/** Somebody whose graphics card fails is at the board again, with everything that can be pressed where it was. */
async function loseAt(browser, url, to, share) {
  const { context, tab, problems } = await sitDown(browser, url)
  await setOff(tab, to)
  await sleep(share === 1 ? WAY_MS + 1000 : WAY_MS * (0.065 + 0.85 * share))
  await tab.evaluate(() => document.querySelector('[role=img] canvas, canvas[role=img]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await until(() => tab.evaluate(() => !document.querySelector('[inert]') && !document.querySelector('aside[aria-label="Away from the board"]')), `the board after a loss at ${share}`)
  await tab.getByRole('region', { name: /move$/ }).waitFor()
  assert.deepEqual(problems, [], `The console, when the card was lost at ${share}`)
  await context.close()
  console.log(`  ${to}, lost at ${share}: back at the board`)
}

if (stills) mkdirSync(resolve(stills), { recursive: true })
const work = workFolder('tgw-flight-')
let server
let browser
try {
  server = await startServer({ page: built ? resolve(built) : buildPage(work.path), work: work.path })
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--ignore-gpu-blocklist', '--enable-gpu'] })
  if (loss) for (const to of places) for (const share of LOST_AT) await loseAt(browser, server.url, to, share)
  else {
    const { tab, problems, asked } = await sitDown(browser, server.url)
    for (let trip = 1; trip <= Number(trips); trip++) {
      const { out, home } = await thereAndBack(tab, places[(trip - 1) % places.length])
      const kept = await tab.evaluate(() => ({ ...window.kept }))
      console.log(`${level}, trip ${trip}: on the card ${Object.entries(kept).map(([what, many]) => `${many} ${what}`).join(', ')}`)
      if (times) {
        tell('out', out)
        tell('home', home)
      }
      assert.equal(left.after(kept), '', 'Something is left on the graphics card after each trip')
    }
    assert.deepEqual(await tab.evaluate(() => window.broken), [], 'The security policy was broken')
    assert.deepEqual(problems, [], 'The console')
    assert.deepEqual(asked.filter((url) => !url.startsWith(server.url) && !url.startsWith(server.url.replace('http', 'ws'))), [], 'Something was asked of another host')
  }
  console.log('The way there and back is as it should be.')
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
