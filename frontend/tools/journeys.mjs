// Plays the beginning of a game against one bot, and has a journey begin by itself: npm run world:journeys
// The land is the invented one, lent to a place that has been built, and everything is drawn on the processor. It proves that the way there and
// back is made whole, that the game goes on meanwhile, what brings somebody home, and that nothing is fetched by whoever does not want it.
//   --page <folder>   a page already built with maps of a built place
//   --keep <folder>   saves pictures of the panels on a laptop and on a phone, upright and on its side
//   --only <name>     one of the parts below: whole, called, again, hidden, cut, failing, spared or without
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'
import { lendLand } from './world/lend.mjs'

const PLACE = { name: 'The Gleneagles Hotel', placeId: 'the-gleneagles-hotel', category: 'hotel' }
const PATIENCE = 60_000
const AWAY_PATIENCE = 300_000 // a flight takes 23 seconds of its own time, and each picture of it far longer than it should
const SIZES = { laptop: { width: 1366, height: 768 }, upright: { width: 390, height: 844 }, sideways: { width: 844, height: 390 } }
/** Coming home takes 1.5 seconds from the place, a little less from on the way there, and one from the board itself, give or take a picture or two. */
const [LEAST_MS, MOST_MS] = [900, 1700]
const NO_CREDITS = /not connected with|©|licen[cs]e|credits/i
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

/**
 * A clock for the page that, once started, goes on by a sixtieth of a second with each refresh of the screen, however long a picture took to
 * draw. It says when the page was at the board again.
 */
function keepOwnClock() {
  const [now, refresh] = [performance.now.bind(performance), requestAnimationFrame.bind(window)]
  let [ahead, stoodAt, last, from, back] = [0, null, 0, 0, null]
  performance.now = () => stoodAt ?? now() + ahead
  window.requestAnimationFrame = (draw) => refresh((at) => {
    if (stoodAt !== null && at !== last) {
      last = at
      stoodAt += 1000 / 60
      if (!document.querySelector('aside[aria-label="Away from the board"]')) back ??= stoodAt
    }
    draw(performance.now())
  })
  // a picture left out because the processor is slow to draw would count as time gone by
  const card = WebGL2RenderingContext.prototype
  const ask = card.getSyncParameter
  card.getSyncParameter = function (...what) { return stoodAt === null ? ask.apply(this, what) : this.SIGNALED }
  window.ownClock = {
    start() { [stoodAt, from, back] = [now() + ahead, now() + ahead, null] },
    stop() {
      const took = (back ?? stoodAt) - from // it may be stopped before the next refresh has seen that they are back
      ahead = stoodAt - now()
      stoodAt = null
      return took
    },
  }
}

/** The store of maps waits 5 seconds, 30 and 120 before it tries again, which nobody has time for here. */
function hurryTries() {
  const wait = window.setTimeout
  window.setTimeout = (act, ms, ...rest) => wait(act, [5_000, 30_000, 120_000].includes(ms) ? 100 : ms, ...rest)
}

/** Somebody in a game with one bot. `change` may put something into each state that the server sends, as if it had happened. */
async function sitDown(browser, url, { settings = {}, reducedMotion = 'no-preference', viewport = SMALL, prepare } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion })
  if (prepare) await context.addInitScript(prepare)
  await context.addInitScript((chosen) => localStorage.getItem('tgw-settings') ?? localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true, ...chosen }, version: 0 })), settings)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { page, context, state: null, id: null, sent: [], maps: [], problems: [], change: () => {}, held: null }
  page.on('request', (request) => { if (request.url().includes('/assets/world/')) person.maps.push(request.url()) })
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' || /could not be made|Taken off/.test(message.text())) person.problems.push(message.text().slice(0, 300)) })
  await page.routeWebSocket(/\/ws/, (socket) => {
    if (person.isCutOff) return void socket.close({ code: 1011 })
    person.cutOff = () => {
      person.isCutOff = true
      return socket.close({ code: 1011 })
    }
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
  await until(() => maps.length > 0, 'the map of the world', AWAY_PATIENCE)
}

/** By the keyboard, as somebody would who cannot press the globe. */
async function flyThere(person) {
  await button(person, 'Look round the world').focus()
  await person.page.keyboard.press('Enter')
  await button(person, 'Fly there').focus()
  await person.page.keyboard.press('Enter')
  await flying(person)
}
const flying = ({ page }) => page.getByRole('status').filter({ hasText: /^Flying to/ }).waitFor({ timeout: AWAY_PATIENCE })
const home = (person) => away(person).waitFor({ state: 'detached', timeout: AWAY_PATIENCE })
const somewhereToGo = (person) => until(() => person.page.evaluate(() => document.querySelector('button[data-way-in=door]') !== null), 'somewhere to go', AWAY_PATIENCE)

/** How long coming home takes by the page's own clock, once `act` has called. */
async function timeHome(person, act) {
  await person.page.evaluate(() => window.ownClock.start())
  await act()
  await home(person)
  return person.page.evaluate(() => window.ownClock.stop())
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
    await flying(person)
    tell('flying')
    await pictures(person, 'out')
    await page.getByText(/Drag to look round/).waitFor({ timeout: AWAY_PATIENCE })
    tell('there')
    assert.equal(await away(person).getByText(NO_CREDITS).count(), 0, 'Credits stand over the picture')
    await pictures(person, 'there')
    await page.getByRole('status').filter({ hasText: /^Flying home/ }).waitFor({ timeout: AWAY_PATIENCE })
    tell('going home')
    assert(await page.getByText('It is your turn at the table.').isVisible(), 'The game stood still')
    await home(person)
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    await page.getByRole('region', { name: 'Your move' }).waitFor()
    await pictures(person, 'home')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Whatever the table wants of somebody brings them home, and so does Escape. The server is told nothing in all this. */
  async called(browser, url) {
    const person = await sitDown(browser, url, { prepare: keepOwnClock })
    const { page, sent, problems } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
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
      await flyThere(person)
      if (name === 'vote') await page.getByText(/Drag to look round/).waitFor({ timeout: AWAY_PATIENCE }) // the longest way home of all
      if (change) change(state)
      const took = await timeHome(person, () => (change ? person.show(state) : page.keyboard.press(name)))
      tell(`home for: ${name}, in ${Math.round(took)} ms`)
      assert(took > LEAST_MS && took < MOST_MS, `It took ${Math.round(took)} ms to come home for: ${name}`)
      if (name !== 'vote') await page.getByRole('region', { name: /move$/ }).waitFor()
    }
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** One can still fly after a change of graphics level, and a second time, and is at the table again when the graphics card goes. */
  async again(browser, url) {
    const person = await sitDown(browser, url, { settings: { quality: 'medium' } }) // from here down to Low the maps change as well
    const { page, problems } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
    person.wait()
    await button(person, 'Settings').focus()
    await page.keyboard.press('Enter')
    await page.getByRole('radio', { name: /^Low/ }).check({ force: true })
    await page.keyboard.press('Escape')
    await sleep(1000)
    await somewhereToGo(person)
    for (const trip of ['first', 'second']) {
      await flyThere(person)
      await page.keyboard.press('Escape')
      await home(person)
      tell(`home from the ${trip} journey at another level`)
      await until(() => page.evaluate(() => document.activeElement?.textContent === 'Look round the world'), 'the keyboard to have its place back')
    }
    await flyThere(person)
    await page.evaluate(() => document.querySelector('[role=img] canvas, canvas[role=img]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await home(person)
    await page.getByRole('region', { name: /move$/ }).waitFor()
    await button(person, 'Look round the world').focus()
    await page.keyboard.press('Enter')
    await button(person, 'See the picture').waitFor() // stills are all there is without a card
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Nothing of a place is fetched for a page that is out of sight, and the journey begins once it is looked at. */
  async hidden(browser, url) {
    const person = await sitDown(browser, url)
    const { page, maps, problems } = person
    const show = (hidden) => page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
    await wantTheWorld(person)
    await somewhereToGo(person)
    await finishTurn(person)
    person.wait()
    await show(true)
    const before = maps.length
    goOut(person)
    person.show(person.state)
    await sleep(6000)
    assert.equal(maps.length, before, 'A map was fetched for a page that nobody sees')
    assert.equal(await away(person).count(), 0)
    await show(false)
    await away(person).waitFor({ timeout: AWAY_PATIENCE })
    assert(maps.length > before)
    await flying(person)
    await page.locator('canvas').first().dispatchEvent('pointerdown') // nobody asked for this one, so a press ends it
    await home(person)
    await button(person, /^See where/).waitFor() // and it is offered again
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Somebody whose connection goes is told and brought home, and can go again once it is back. */
  async cut(browser, url) {
    const person = await sitDown(browser, url)
    const { page } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
    await flyThere(person)
    await person.cutOff()
    await away(person).getByText(/^Connection lost/).waitFor()
    await pictures(person, 'cut')
    await home(person)
    await page.getByText(/^Connection lost/).waitFor()
    person.isCutOff = false
    await page.getByText(/^Connection lost/).waitFor({ state: 'detached', timeout: PATIENCE })
    await flyThere(person)
    await page.keyboard.press('Escape')
    await home(person)
    assert.deepEqual(person.problems.filter((problem) => !/WebSocket/.test(problem)), [], 'The console')
    await person.context.close()
  },

  /** Maps that cannot be had leave the board as it was, and a few words. */
  async failing(browser, url) {
    const person = await sitDown(browser, url, { prepare: hurryTries })
    const { page, problems } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
    person.wait()
    // the open list begins on the likely place by itself, and is not to use up its tries before anybody has asked
    const asked = Promise.withResolvers()
    await page.route('**/assets/world/**', (route) => asked.promise.then(() => route.abort()))
    const before = person.maps.length
    await button(person, 'Look round the world').focus()
    await page.keyboard.press('Enter')
    await button(person, 'Fly there').click()
    await page.getByText(/^Getting .* ready/).waitFor()
    await pictures(person, 'getting')
    asked.resolve()
    await page.getByText(/could not be reached just now/).waitFor()
    await pictures(person, 'failed')
    const tries = person.maps.slice(before).filter((address, _, all) => address === all[0]).length
    assert.equal(tries, 2, 'It has to try again once, and then tell whoever waits')
    assert.equal(await away(person).count(), 0)
    await page.getByRole('region', { name: /move$/ }).waitFor()
    assert.deepEqual(problems.filter((problem) => !/could not be made|Failed to load resource/.test(problem)), [], 'The console')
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
    calm.wait() // or the real game would play on over the one that is shown here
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
    await page.keyboard.press('Escape')
    await still.waitFor({ state: 'detached' })
    calm.show({ ...calm.state, phase: 'over', winnerId: calm.id, players: calm.state.players.map((player) => (player.id === calm.id ? { ...player, dreamTurn: 1, dreamId: PLACE.placeId } : player)) })
    await button(calm, 'See your dream once more').waitFor()
    await pictures(calm, 'over')
    await button(calm, 'See your dream once more').click()
    await still.waitFor()
    calm.show({ ...calm.state, phase: 'roll', winnerId: '' }) // the table plays on
    await still.waitFor({ state: 'detached' })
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
  // each in a browser of its own, since each keeps a processor or two busy with drawing, and half as many at once as there are processors
  const playNext = async () => {
    const next = parts.shift()
    if (!next) return
    const { name, part, page } = next
    const server = await startServer({ page, work: work.path })
    servers.push(server)
    const browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    browsers.push(browser)
    await part(browser, server.url)
    console.log(`${name}: as it should be`)
    return playNext()
  }
  await Promise.all(parts.slice(0, Math.max(1, availableParallelism() / 2)).map(playNext))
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
