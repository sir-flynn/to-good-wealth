// Plays the beginning of a game against one bot, and has a journey begin by itself: npm run world:journeys
// The land is the invented one, lent to a place that has been built, and everything is drawn on the processor. It proves that the way there and
// back is made whole, that the game goes on meanwhile, what brings somebody home, and that nothing is fetched by whoever does not want it.
//   --page <folder>   a page already built with maps of a built place
//   --keep <folder>   saves pictures of the panels on a laptop and on a phone, upright and on its side
//   --only <name>     one of the parts below: whole, called, spared or without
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
/** Small, since every dot of a flight is drawn on the processor. */
const SMALL = { width: 360, height: 240 }
const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
const { values: { page: built, keep, only } } = parseArgs({ options: { page: { type: 'string' }, keep: { type: 'string' }, only: { type: 'string' } } })

const button = ({ page }, name) => page.getByRole('button', { name })
const away = ({ page }) => page.getByRole('complementary', { name: 'Away from the board' })
const since = Date.now()
const tell = (words) => process.env.TELL && console.log(((Date.now() - since) / 1000).toFixed(1), words)
/** What is on the page just now, at each of the sizes that people have. `again` opens what another layout has closed. */
async function pictures({ page }, name, again) {
  if (!keep) return
  const usual = page.viewportSize()
  for (const [size, viewport] of Object.entries(SIZES)) {
    await page.setViewportSize(viewport)
    await sleep(500)
    await again?.()
    await page.screenshot({ path: join(resolve(keep), `${name}-${size}.png`), timeout: PATIENCE })
  }
  await page.setViewportSize(usual)
}

/** Somebody in a game with one bot. `change` may put something into each state that the server sends, as if it had happened. */
async function sitDown(browser, url, { settings = {}, reducedMotion = 'no-preference', viewport = SMALL } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion })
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
    /** A state that did not come from the server, for something that happens between two moves. */
    person.show = (state) => pass(JSON.stringify({ type: 'state', state }))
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
  await pictures(person, 'slowly')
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
  async whole(browser, url) {
    const person = await sitDown(browser, url)
    const { page, sent, problems } = person
    await wantTheWorld(person)
    tell('fetching')
    await finishTurn(person)
    tell('turn over')
    goOut(person)
    person.show(person.state)
    person.wait()
    await away(person).waitFor({ timeout: AWAY_PATIENCE })
    person.goOn()
    tell('away')
    const moves = sent.length
    const at = person.state.turnNo
    await page.getByRole('status').filter({ hasText: /^Flying to/ }).waitFor({ timeout: AWAY_PATIENCE })
    tell('flying')
    await pictures(person, 'out')
    await page.getByText(/Drag to look round/).waitFor({ timeout: AWAY_PATIENCE })
    tell('there')
    await pictures(person, 'there')
    if (keep) {
      await button(person, 'All credits and licences').click()
      await pictures(person, 'credits')
      await button(person, 'Close').click()
    }
    await page.getByRole('status').filter({ hasText: /^Flying home/ }).waitFor({ timeout: AWAY_PATIENCE })
    tell('going home')
    await away(person).waitFor({ state: 'detached', timeout: AWAY_PATIENCE })
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    await until(() => isMine(person), 'the turn to come round')
    assert(person.state.turnNo > at || isMine(person), 'The game stood still')
    await page.getByRole('region', { name: 'Your move' }).waitFor()
    await pictures(person, 'home')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Whatever the table wants of somebody brings them home, and so does Escape. The server is told nothing in all this. */
  async called(browser, url) {
    const person = await sitDown(browser, url)
    const { page, sent, problems } = person
    await wantTheWorld(person)
    await button(person, 'Look round the world').waitFor({ state: 'attached' })
    await until(() => person.maps.length > 0 && page.evaluate(() => document.querySelector('button[class*=door]') !== null), 'somewhere to go')
    person.wait()
    const moves = sent.length
    const botIn = (state) => state.players.find(({ id }) => id !== person.id)
    const calls = {
      vote: (state) => { state.call = { byId: botIn(state).id, yes: [botIn(state).id], waiting: [person.id] } },
      turn: (state) => Object.assign(state, { phase: 'roll', turnId: person.id, turnNo: state.turnNo + 1 }),
      clock: (state) => Object.assign(state, { phase: 'roll', turnId: person.id, deadline: Date.now() + 20_000 }),
      Escape: null,
    }
    const real = structuredClone(person.state)
    for (const [name, change] of Object.entries(calls)) {
      const state = structuredClone(real)
      if (name === 'turn') Object.assign(botIn(state), { bot: false, connected: true })
      Object.assign(state, { phase: 'roll', turnId: botIn(state).id, waiting: [], card: null })
      person.show(state)
      await button(person, 'Look round the world').focus()
      await page.keyboard.press('Enter')
      await button(person, 'Fly there').click()
      await page.getByRole('status').filter({ hasText: /^Flying to/ }).waitFor({ timeout: AWAY_PATIENCE })
      if (change) {
        change(state)
        person.show(state)
      } else await page.keyboard.press(name)
      await away(person).waitFor({ state: 'detached', timeout: AWAY_PATIENCE })
      tell(`home for: ${name}`)
      if (name !== 'vote') await page.getByRole('region', { name: /move$/ }).waitFor()
    }
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Nothing is fetched for somebody who refused it or wants no movement, who is shown a still. */
  async spared(browser, url) {
    const refuser = await sitDown(browser, url, { settings: { world: false }, viewport: SIZES.laptop })
    await sleep(5000)
    assert.equal(await button(refuser, 'Look round the world').count(), 0, 'There is a door to nowhere')
    const choices = refuser.page.getByRole('group', { name: 'The real world' })
    const openSettings = async () => {
      if (!(await choices.isVisible())) await button(refuser, 'Settings').click()
      await choices.evaluate((group) => group.scrollIntoView({ block: 'center' }))
    }
    await openSettings()
    assert.equal(await choices.getByRole('switch').count(), 2)
    await pictures(refuser, 'settings', openSettings)
    await refuser.context.close()

    const calm = await sitDown(browser, url, { settings: { journeys: false }, reducedMotion: 'reduce', viewport: SIZES.laptop })
    const { page } = calm
    await button(calm, 'Look round the world').focus()
    await page.keyboard.press('Enter')
    await pictures(calm, 'list')
    await button(calm, 'Close').click()
    goOut(calm)
    calm.show(calm.state)
    await button(calm, /^See where/).waitFor() // offered, since they want none to begin by itself
    await pictures(calm, 'offer')
    await button(calm, /^See where/).click()
    const still = page.getByRole('complementary', { name: /^A picture of/ })
    await until(() => still.locator('img').evaluate((image) => image.complete && image.naturalWidth > 0), 'the still')
    await pictures(calm, 'still')
    await button(calm, 'Close the picture').click()
    calm.show({ ...calm.state, phase: 'over', winnerId: calm.id, players: calm.state.players.map((player) => (player.id === calm.id ? { ...player, dreamTurn: 1, dreamId: PLACE.placeId } : player)) })
    await button(calm, 'See your dream once more').waitFor()
    await pictures(calm, 'over')
    await calm.context.close()
    for (const { maps, problems } of [refuser, calm]) {
      assert.deepEqual(maps, [], 'A map was fetched that nobody may have')
      assert.deepEqual(problems, [], 'The console')
    }
  },
}

/** A page that was built without maps is as it always was: nothing to press, nothing to choose, and nothing asked for. */
async function without(browser, url) {
  const person = await sitDown(browser, url, { viewport: SIZES.laptop })
  const asked = []
  person.page.on('request', (request) => asked.push(request.url()))
  goOut(person)
  person.show(person.state)
  await sleep(5000)
  assert.equal(await person.page.getByRole('button', { name: /^(Look round the world|See where)/ }).count(), 0)
  await button(person, 'Settings').click()
  await person.page.getByRole('group', { name: 'Motion' }).waitFor()
  assert.equal(await person.page.getByRole('group', { name: 'The real world' }).count(), 0)
  assert.deepEqual([...person.maps, ...asked.filter((address) => /world|gleneagles|Credits/i.test(address))], [], 'Something of the world was asked for')
  assert.deepEqual(person.problems, [], 'The console')
  await person.context.close()
}

const work = workFolder('tgw-journeys-')
const servers = []
const browsers = []
try {
  if (keep) mkdirSync(resolve(keep), { recursive: true })
  const page = built ? resolve(built) : buildPage(work.path, lendLand(join(work.path, 'maps'), PLACE.placeId))
  const bareWork = join(work.path, 'bare')
  mkdirSync(join(bareWork, 'none'), { recursive: true })
  const wanted = (name) => !only || name === only
  const parts = Object.entries(PARTS).filter(([name]) => wanted(name)).map(([name, part]) => ({ name, part, page }))
  if (wanted('without')) parts.push({ name: 'without', part: without, page: buildPage(bareWork, join(bareWork, 'none')) })
  // each in a browser of its own, since each keeps one processor busy with drawing
  await Promise.all(parts.map(async ({ name, part, page }) => {
    const server = await startServer({ page, work: work.path })
    servers.push(server)
    const browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    browsers.push(browser)
    await part(browser, server.url)
    console.log(`${name}: as it should be`)
  }))
} catch (error) {
  for (const context of browsers.flatMap((browser) => browser.contexts())) for (const tab of context.pages()) {
    console.error(await tab.locator('body').innerText().catch(() => ''))
    if (keep) await tab.screenshot({ path: join(resolve(keep), 'failed.png') }).catch(() => {})
  }
  throw error
} finally {
  await Promise.all(browsers.map((browser) => browser.close()))
  await Promise.all(servers.map((server) => server.stop()))
  work.remove()
}
