// Draws a table of two with its towns in the real page, from the real server, and fails if they are not there: npm run towns:table
// The board goes on without its towns when anything is wrong with them, so no other tool that plays a game would notice. Everything is drawn on the
// processor, and the page is told that it has a graphics card, for without one there are no towns.
//   --page <folder>   a page already built
//   --keep <folder>   saves a picture of each town
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { launch } from '../browsers.mjs'
import { NAMES } from '../names.mjs'
import { readAll } from '../player.mjs'
import { buildPage, startServer, until, workFolder } from '../serve.mjs'

const PATIENCE = 60_000
/** With less motion the camera is there with the next picture, and without a graphics card each can take a second. So they are counted, and not the seconds. */
const PICTURES = 12
/** How much of the picture has to be green ground, from 0 to 1. Sea and sky have none of it at dusk, and a town between 0.07 and 0.5. */
const LEAST_GREEN = 0.03
const TOWNS = /\/assets\/Towns-/
const { values: { page: built, keep } } = parseArgs({ options: { page: { type: 'string' }, keep: { type: 'string' } } })
if (keep) mkdirSync(keep, { recursive: true })

function prepare() {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true, sky: 'dusk', weather: false }, version: 0 }))
  const card = WebGL2RenderingContext.prototype
  const ask = card.getParameter
  card.getParameter = function (what) { return what === 0x9246 ? 'A card for looking at towns' : ask.call(this, what) }
}

/** A page that lacks a part of itself reloads, but only twice for one release. This one has: see src/newRelease.ts. */
function haveReloaded() {
  const entry = document.querySelector('script[type="module"][src]').getAttribute('src')
  sessionStorage.setItem('tgw-reloads', JSON.stringify({ entry, times: 2, at: Date.now() }))
}

async function sitDown(browser, url, viewport, before = () => {}) {
  const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' })
  await context.addInitScript(prepare)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const paper = await browser.newPage() // where pictures are looked into, as the game's own page may not open them
  const person = { page, paper, context, problems: [], bar: page.locator('#town-bar'), said: page.getByRole('complementary', { name: 'The towns' }), button: page.locator('#town-bar button').filter({ hasText: NAMES.toTown }), back: page.getByRole('button', { name: NAMES.backToBoard }) }
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') person.problems.push(message.text().slice(0, 300)) })
  await before(page)
  await page.goto(url)
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await page.getByRole('button', { name: NAMES.create }).tap()
  await page.getByRole('button', { name: NAMES.addBot }).tap()
  await page.getByRole('button', { name: NAMES.start }).tap()
  // a bot may have gone first, and a turn of one's own that comes during a visit calls the camera home, as it should
  await readAll(person, { to: NAMES.roll, patience: PATIENCE })
  return person
}

/** How much of a part of the window is greener than it is blue. */
async function greenIn({ page, paper }, name, area) {
  const picture = await page.screenshot({ timeout: PATIENCE, ...(keep && { path: join(resolve(keep), `${name}.png`) }) })
  return paper.evaluate(async ([data, area]) => {
    const image = await createImageBitmap(await (await fetch(data)).blob())
    const [x, y, wide, high] = [area.left * image.width, area.top * image.height, (area.right - area.left) * image.width, (area.bottom - area.top) * image.height].map(Math.round)
    const drawn = new OffscreenCanvas(wide, high).getContext('2d')
    drawn.drawImage(image, x, y, wide, high, 0, 0, wide, high)
    const dots = drawn.getImageData(0, 0, wide, high).data
    let green = 0
    for (let i = 0; i < dots.length; i += 4) if (dots[i + 1] > dots[i + 2] + 8) green++
    return green / (wide * high)
  }, [`data:image/png;base64,${picture.toString('base64')}`, area])
}

async function isAt(person, name, words, area) {
  const where = person.said.getByRole('status') // the button is called the same before anybody has gone
  await until(async () => person.problems.length || (await where.allInnerTexts()).some((said) => said.includes(words)), `the bar to say ${words}`, PATIENCE)
  assert.deepEqual(person.problems, [], `The console, on the way to ${words}`)
  const began = Date.now()
  await person.page.evaluate((count) => new Promise((done) => {
    const next = () => (count-- > 0 ? requestAnimationFrame(next) : done())
    next()
  }), PICTURES)
  const took = Date.now() - began
  const green = await greenIn(person, name, area)
  console.log(`${name}: ${(green * 100).toFixed(0)}% green, ${PICTURES} pictures and ${took} ms after the bar said so`)
  assert(green > LEAST_GREEN, `There is no town to be seen at ${words}`)
}

/** Both towns stand by themselves on a laptop, and can be gone to. */
async function laptop(browser, url) {
  const person = await sitDown(browser, url, { width: 1366, height: 768 })
  const { page, button, back, problems } = person
  await until(() => problems.length || button.isVisible(), 'the towns', PATIENCE)
  assert.deepEqual(problems, [], 'The console, before there were any towns')
  const area = { left: 0.3, right: 0.65, top: 0.25, bottom: 0.65 }
  await button.tap()
  await isAt(person, 'mine', 'Your town', area)
  await back.tap()
  await page.getByRole('button', { name: NAMES.theirCard }).tap()
  const visit = page.getByRole('button', { name: NAMES.visitTown })
  const theirs = (await visit.innerText()).replace('Visit ', '')
  await visit.tap()
  await isAt(person, 'theirs', theirs, area)
  assert.deepEqual(problems, [], 'The console')
  await person.context.close()
}

/**
 * An upright phone fetches them only when somebody asks, says so if they cannot be had, and tries again. The sheet folds for as long as they look, on a
 * turn of their own too, and nobody is offered a town while the connection is lost.
 */
async function phone(browser, url) {
  let [fails, cut] = [true, () => {}]
  const person = await sitDown(browser, url, { width: 390, height: 844 }, async (page) => {
    await page.route(TOWNS, (route) => (fails ? route.abort() : route.continue()))
    await page.routeWebSocket(/\/ws/, (socket) => {
      const server = socket.connectToServer()
      cut = () => { void socket.close({ code: 1011 }); void server.close() }
    })
  })
  const { page, bar, button, back, problems } = person
  const look = () => page.getByRole('button', { name: NAMES.lookRoundHere }).tap() // what a phone has of them lies behind one button
  const says = (words) => bar.getByText(words).waitFor()
  await page.evaluate(haveReloaded)
  await look()
  await button.tap()
  await look()
  await says('The towns could not be fetched.')
  assert(problems.length > 0, 'The console says nothing of towns that could not be fetched')
  problems.length = 0
  fails = false
  await button.filter({ hasText: NAMES.tryAgain }).tap()
  await isAt(person, 'phone', 'Your town', { left: 0.1, right: 0.9, top: 0.28, bottom: 0.44 }) // above the things, whose paper would count as green
  const move = page.getByRole('region', { name: NAMES.move })
  assert.equal(await move.count(), 0, 'The sheet lies over the town')
  await back.tap()
  await move.waitFor()
  await look()
  await button.filter({ hasText: NAMES.yourTown }).waitFor()
  assert.deepEqual(problems, [], 'The console')
  await page.route('**/*', (route) => route.abort()) // so that it stays lost
  await page.routeWebSocket(/\/ws/, (socket) => { void socket.close({ code: 1011 }) })
  cut()
  await says('The connection is lost.')
  assert.equal(await button.getAttribute('aria-disabled'), 'true', 'A town is offered while the connection is lost')
  await person.context.close()
}

const { SMOKE_BROWSER: engine = 'chromium' } = process.env
const work = workFolder('towns-table-')
let server
let browser
try {
  server = await startServer({ page: built ? resolve(built) : buildPage(work.path), work: work.path })
  browser = await launch(engine)
  const parts = await Promise.allSettled([laptop, phone].map((part) => part(browser, server.url)))
  const wrong = parts.flatMap(({ reason }) => reason ?? [])
  if (wrong.length) throw new AggregateError(wrong, 'The towns are not as they should be')
  console.log('Both towns stand, and can be gone to.')
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
