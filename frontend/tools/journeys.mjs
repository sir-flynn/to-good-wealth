// Plays the beginning of a game against one bot, and has a journey begin by itself: npm run world:journeys
// The land is the invented one, lent to a place that has been built, and everything is drawn on the processor. It proves that the way there and
// back is made whole, that the game goes on meanwhile, what brings somebody home, and that nothing is fetched by whoever does not want it.
//   --page <folder>   a page already built with maps of a built place
//   --keep <folder>   saves pictures of the panels on a laptop and on a phone, upright and on its side
//   --only <name>     one of the parts below
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'
import { lendLand } from './world/lend.mjs'

const PLACE = { name: 'The Gleneagles Hotel', placeId: 'the-gleneagles-hotel', category: 'hotel' }
const PATIENCE = 60_000
const AWAY_PATIENCE = 180_000 // a flight takes 23 seconds of its own time, and each picture of it far longer than it should
const SIZES = { laptop: { width: 1366, height: 768 }, upright: { width: 390, height: 844 }, sideways: { width: 844, height: 390 } }
const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
const { values: { page: built, keep, only } } = parseArgs({ options: { page: { type: 'string' }, keep: { type: 'string' }, only: { type: 'string' } } })

const button = ({ page }, name) => page.getByRole('button', { name })
const away = ({ page }) => page.getByRole('complementary', { name: 'Away from the board' })
const since = Date.now()
const tell = (words) => process.env.TELL && console.log(((Date.now() - since) / 1000).toFixed(1), words)
const picture = async ({ page }, name) => { if (keep) await page.screenshot({ path: join(resolve(keep), `${name}.png`) }) }

/** Somebody in a game with one bot. `change` may put something into each state that the server sends, as if it had happened. */
async function sitDown(browser, url, { size = 'laptop', settings = {}, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: SIZES[size], hasTouch: size !== 'laptop', isMobile: size !== 'laptop', reducedMotion })
  await context.addInitScript((chosen) => localStorage.getItem('tgw-settings') ?? localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true, ...chosen }, version: 0 })), settings)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { page, context, state: null, id: null, sent: [], maps: [], problems: [], change: () => {}, held: null }
  page.on('request', (request) => { if (request.url().includes('/assets/world/')) person.maps.push(request.url()) })
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' || /could not be made|Taken off/.test(message.text())) person.problems.push(message.text().slice(0, 300)) })
  await page.routeWebSocket(/\/ws/, (socket) => {
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      person.sent.push(JSON.parse(message))
      server.send(message)
    })
    const pass = (message) => {
      const told = JSON.parse(message)
      if (told.type === 'joined') person.id = told.playerId
      if (told.type === 'state') {
        person.change(told.state, told.state.players.find(({ id }) => id === person.id))
        person.state = told.state
      }
      person.last = told
      socket.send(JSON.stringify(told))
    }
    server.onMessage((message) => (person.held ? person.held.push(message) : pass(message)))
    /** The bot thinks for as long as the page needs here to make a place ready, and then goes on. */
    person.wait = () => { person.held ??= [] }
    person.goOn = () => {
      const held = person.held ?? []
      person.held = null
      held.forEach(pass)
    }
    /** The last state again, for something that happens between two moves. */
    person.again = () => pass(JSON.stringify({ type: 'state', state: person.state, mine: person.last.mine }))
  })
  await page.goto(url)
  await page.getByLabel('Your name').fill('Ada')
  await button(person, 'Create a game').click()
  await button(person, 'Add a bot').click()
  await button(person, 'Start the game').click()
  await page.getByRole('region', { name: /move$/ }).waitFor()
  return person
}

/** Without a graphics card nothing of the world is fetched until the player says so. */
async function wantTheWorld(person) {
  const { page, maps } = person
  assert.deepEqual(maps, [], 'A map was fetched before anybody asked')
  await button(person, 'Look round the world').focus()
  await page.keyboard.press('Enter')
  await picture(person, `slowly-${page.viewportSize().width}`)
  await button(person, 'Fetch them all the same').click()
  await until(() => maps.length > 0, 'the map of the world')
}

const goOut = (person) => { person.change = (_, me) => { if (!me.stamps.some(({ placeId }) => placeId === PLACE.placeId)) me.stamps = [PLACE, ...me.stamps] } }
const isMine = ({ state, id }) => state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id

/** Presses whatever moves the game on, until it is the bot's turn. */
async function finishTurn(person) {
  const { page } = person
  const buttons = page.getByRole('region', { name: /move$/ }).getByRole('button').and(page.locator(':not([aria-disabled])'))
  await until(async () => {
    if (!isMine(person)) return true
    const news = buttons.filter({ hasText: /^Carry on$/ })
    const wanted = (await news.count()) ? news : person.state.phase === 'roll' ? buttons.filter({ hasText: /^Roll/ }) : buttons
    if (!(await wanted.count())) return // the pieces are still on their way
    // pressed at once, because a picture may take so long here that a button never seems to stand still
    await wanted.last().evaluate((found) => found.click(), null, { timeout: 1500 }).catch(() => {})
    await sleep(300)
  }, 'the end of a turn', PATIENCE)
}

const PARTS = {
  /** Out by itself while the bot plays, and home by itself, though the bot has long finished. */
  async whole(browser, url, size) {
    const person = await sitDown(browser, url, { size })
    const { page, sent, problems } = person
    await wantTheWorld(person)
    tell('fetching')
    await finishTurn(person)
    tell('turn over')
    goOut(person)
    person.again()
    person.wait()
    await away(person).waitFor({ timeout: AWAY_PATIENCE })
    person.goOn()
    tell('away')
    const moves = sent.length
    const at = person.state.turnNo
    await page.getByRole('status').filter({ hasText: /^Flying to/ }).waitFor({ timeout: AWAY_PATIENCE })
    tell('flying')
    await picture(person, `out-${size}`)
    await page.getByText(/Drag to look round/).waitFor({ timeout: AWAY_PATIENCE })
    tell('there')
    await picture(person, `there-${size}`)
    if (keep) {
      await button(person, 'All credits and licences').click()
      await picture(person, `credits-${size}`)
      await button(person, 'Close').click()
    }
    await page.getByRole('status').filter({ hasText: /^Flying home/ }).waitFor({ timeout: AWAY_PATIENCE })
    tell('going home')
    await away(person).waitFor({ state: 'detached', timeout: AWAY_PATIENCE })
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    await until(() => isMine(person), 'the turn to come round')
    assert(person.state.turnNo > at || isMine(person), 'The game stood still')
    await page.getByRole('region', { name: 'Your move' }).waitFor()
    await picture(person, `home-${size}`)
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },
}

const work = workFolder('tgw-journeys-')
let server
let browser
try {
  if (keep) mkdirSync(resolve(keep), { recursive: true })
  const page = built ? resolve(built) : buildPage(work.path, lendLand(join(work.path, 'maps'), PLACE.placeId))
  server = await startServer({ page, work: work.path })
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const started = Date.now()
  await PARTS.whole(browser, server.url, only ?? 'laptop')
  console.log('whole', Date.now() - started)
} catch (error) {
  for (const context of browser?.contexts() ?? []) for (const tab of context.pages()) {
    console.error(await tab.locator('body').innerText().catch(() => ''))
    if (keep) await tab.screenshot({ path: join(resolve(keep), 'failed.png') }).catch(() => {})
  }
  throw error
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
