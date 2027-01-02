// Plays the beginning of a game against one bot, and has a journey begin by itself: npm run world:journeys
// The land is the invented one, lent to a place that has been built, and everything is drawn on the processor. It proves that the way there and
// back is made whole, that the game goes on meanwhile, what brings somebody home, and that nothing is fetched by whoever does not want it.
//   --page <folder>   a page already built with maps of a built place
//   --place <id>      flies to another place than Gleneagles, such as town-hall, on the same invented land
//   --keep <folder>   saves pictures of the panels on a laptop and on a phone, upright and on its side
//   --only <names>    some of the parts below, such as whole,again: whole, called, again, hidden, cut, failing, spared and without
// TELL=1 says how long each stretch took, how many pictures were drawn in it, and what the page did meanwhile.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { NAMES } from './names.mjs'
import { putTogether } from '../src/net/own.ts'
import { openCorner } from './player.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'
import { lendLand } from './world/lend.mjs'

const PATIENCE = 60_000
const AWAY_PATIENCE = 300_000 // a flight takes 23 seconds of its own time, and each picture of it far longer than it should
const SIZES = { laptop: { width: 1366, height: 768 }, upright: { width: 390, height: 844 }, sideways: { width: 844, height: 390 } }
/** Coming home takes 1.5 seconds from the place, a little less from on the way there, and one from the board itself, give or take a picture or two. */
const [LEAST_MS, MOST_MS] = [900, 1700]
const NO_CREDITS = /not connected with|©|licen[cs]e|credits/i
/** Small, since every dot of a flight is drawn on the processor. */
const SMALL = { width: 360, height: 240 }
const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
const { values: { page: built, keep, only, place: placeId } } = parseArgs({ options: { page: { type: 'string' }, keep: { type: 'string' }, only: { type: 'string' }, place: { type: 'string', default: 'the-gleneagles-hotel' } } })
const content = (name) => JSON.parse(readFileSync(new URL(`../../backend/internal/game/content/${name}.json`, import.meta.url), 'utf8'))
const listed = [...content('places'), ...content('dreams')].find(({ id }) => id === placeId)
assert(listed, `There is no place called "${placeId}"`)
/** The stamp of it in a passport, which sends somebody there. */
const PLACE = { name: listed.name, placeId, category: listed.category ?? 'hotel' }

const button = ({ page }, name) => page.getByRole('button', { name })
const away = ({ page }) => page.getByRole('complementary', { name: NAMES.away })
const since = Date.now()
/** Says what has just been reached, and what the page has done since it was last asked. */
async function tell({ page, part }, words) {
  if (!process.env.TELL) return
  const did = await page.evaluate(() => window.tellWork())
  console.log(`${((Date.now() - since) / 1000).toFixed(1)} s, ${part}: ${words}. ${did}`)
}
/** Counts the pictures and how long the page is held up, and by which calls to the graphics card. */
function watchWork() {
  let [from, refreshes, drawing, most, pictures, making] = [performance.now(), 0, 0, 0, 0, 0]
  /** How long each worker had something in hand, and how long the card had shaders to make. */
  const working = new Map()
  const inHand = new Map()
  const Usual = window.Worker
  window.Worker = class extends Usual {
    constructor(address, ...how) {
      super(address, ...how)
      this.job = String(address).split('/').at(-1).split('-')[0]
      this.addEventListener('message', () => { inHand.set(this.job, performance.now()) })
    }
    postMessage(...what) {
      inHand.set(this.job, performance.now())
      super.postMessage(...what)
    }
  }
  const asked = new Set()
  const waits = new Map()
  const card = WebGL2RenderingContext.prototype
  const { linkProgram, getProgramParameter, bindFramebuffer, drawElements } = card
  const onto = new WeakMap()
  card.linkProgram = function (program) { asked.add(program); return linkProgram.call(this, program) }
  card.getProgramParameter = function (program, what) {
    const answer = getProgramParameter.call(this, program, what)
    if (answer !== false) asked.delete(program)
    return answer
  }
  let drewBoard = false
  card.bindFramebuffer = function (target, buffer) { onto.set(this, buffer); return bindFramebuffer.call(this, target, buffer) }
  card.drawElements = function (...what) { if (!onto.get(this)) drewBoard = true; return drawElements.apply(this, what) }
  for (const name of ['getProgramParameter', 'getActiveUniform', 'getProgramInfoLog', 'getShaderInfoLog', 'getSyncParameter', 'readPixels', 'linkProgram', 'compileShader', 'texSubImage2D', 'texImage2D', 'bufferData', 'drawElements', 'drawArrays', 'getParameter', 'finish', 'fenceSync', 'texStorage2D', 'compressedTexSubImage2D', 'copyTexSubImage2D']) {
    const real = card[name]
    card[name] = function (...what) {
      const at = performance.now()
      try { return real.apply(this, what) } finally { waits.set(name, (waits.get(name) ?? 0) + performance.now() - at) }
    }
  }
  const refresh = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (draw) => refresh((now) => {
    const at = performance.now()
    draw(now)
    const took = performance.now() - at
    drawing += took
    most = Math.max(most, took)
  })
  let last = performance.now()
  const count = () => {
    const [now, since] = [performance.now(), last]
    last = now
    refreshes++
    if (drewBoard) pictures++
    drewBoard = false
    if (asked.size) making += now - since
    // a worker that has said nothing for a while has finished, or is at one long piece of work: both show as the seconds until it was last heard of
    for (const [job, at] of inHand) if (at >= since) working.set(job, [Math.min(working.get(job)?.[0] ?? at, at), at])
    refresh(count)
  }
  refresh(count)
  window.tellWork = () => {
    const seconds = (performance.now() - from) / 1000
    const slow = [...waits].filter(([, ms]) => ms > 200).sort(([, a], [, b]) => b - a).slice(0, 5).map(([name, ms]) => `${name} ${(ms / 1000).toFixed(1)}`)
    const heard = [...working].map(([job, [first, end]]) => `${job} from ${((first - from) / 1000).toFixed(1)} to ${((end - from) / 1000).toFixed(1)}`)
    const words = `${seconds.toFixed(1)} s with ${refreshes} refreshes and ${pictures} pictures; shaders in the making for ${(making / 1000).toFixed(1)} s${heard.length ? `; ${heard.join(', ')}` : ''}; drawing took ${(drawing / 1000).toFixed(1)} s, at most ${Math.round(most)} ms at once${slow.length ? `; waited for ${slow.join(', ')}` : ''}`
    ;[from, refreshes, drawing, most, pictures, making] = [performance.now(), 0, 0, 0, 0, 0]
    waits.clear()
    working.clear()
    return words
  }
}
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
async function sitDown(browser, url, { part, settings = {}, reducedMotion = 'no-preference', viewport = SMALL, prepare } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion })
  if (process.env.TELL) await context.addInitScript(watchWork)
  if (prepare) await context.addInitScript(prepare)
  await context.addInitScript((chosen) => localStorage.getItem('tgw-settings') ?? localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true, ...chosen }, version: 0 })), settings)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { page, part, context, state: null, id: null, sent: [], maps: [], problems: [], change: () => {}, held: null }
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
        const { state, mine } = putTogether(told.state, told.mine) // the change is to the same player that the page takes for its own
        const player = state.players.find(({ id }) => id === person.id)
        person.change(state, player)
        Object.assign(told, { state, mine: { ...mine, player } })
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
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await button(person, NAMES.create).click()
  await button(person, NAMES.addBot).click()
  await button(person, NAMES.start).click()
  await page.getByRole('region', { name: NAMES.move }).waitFor()
  await tell(person, 'sat down')
  return person
}

/** Without a graphics card nothing of the world is fetched until the player says so. */
async function wantTheWorld(person) {
  const { page, maps } = person
  assert.deepEqual(maps, [], 'A map was fetched before anybody asked')
  await button(person, NAMES.lookRound).focus()
  await page.keyboard.press('Enter')
  await pictures(person, 'slowly')
  await button(person, NAMES.fetchAll).click()
  await until(() => maps.length > 0, 'the map of the world', AWAY_PATIENCE)
  await tell(person, 'fetching')
}

/** By the keyboard, as somebody would who cannot press the globe. */
async function flyThere(person) {
  await button(person, NAMES.lookRound).focus()
  await person.page.keyboard.press('Enter')
  await button(person, NAMES.flyThere).focus()
  await person.page.keyboard.press('Enter')
  await flying(person)
}
async function flying(person) {
  await person.page.getByRole('status').filter({ hasText: NAMES.flyingTo }).waitFor({ timeout: AWAY_PATIENCE })
  await tell(person, 'flying')
}
async function home(person) {
  await away(person).waitFor({ state: 'detached', timeout: AWAY_PATIENCE })
  await tell(person, 'home')
}
async function somewhereToGo(person) {
  await until(() => person.page.evaluate(() => document.querySelector('button[data-way-in=door]') !== null), 'somewhere to go', AWAY_PATIENCE)
  await tell(person, 'somewhere to go')
}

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
  const buttons = page.getByRole('region', { name: NAMES.move }).getByRole('button').and(page.locator(':not([aria-disabled])'))
  await until(async () => {
    if (!isMine(person)) return true
    const news = buttons.filter({ hasText: NAMES.carryOnAlone })
    const wanted = (await news.count()) ? news : person.state.phase === 'roll' ? buttons.filter({ hasText: NAMES.roll }) : buttons
    if (!(await wanted.count())) return // the pieces are still on their way
    // pressed at once, because a picture may take so long here that a button never seems to stand still
    await wanted.last().evaluate((found) => found.click(), null, { timeout: 1500 }).catch(() => {})
    await sleep(300)
  }, 'the end of a turn', PATIENCE)
}

const PARTS = {
  /** Out by itself while the bot plays, and home by itself, though the bot has long finished. */
  async whole(browser, url) {
    const person = await sitDown(browser, url, { part: 'whole' })
    const { page, sent, problems } = person
    await wantTheWorld(person)
    await finishTurn(person)
    await tell(person, 'turn over')
    goOut(person)
    person.show(person.state)
    person.wait()
    await away(person).waitFor({ timeout: AWAY_PATIENCE })
    person.goOn()
    await tell(person, 'away')
    const moves = sent.length
    await flying(person)
    await pictures(person, 'out')
    await page.getByText(/Drag to look round/).waitFor({ timeout: AWAY_PATIENCE })
    await tell(person, 'there')
    assert.equal(await away(person).getByText(NO_CREDITS).count(), 0, 'Credits stand over the picture')
    await pictures(person, 'there')
    await page.getByRole('status').filter({ hasText: NAMES.flyingHome }).waitFor({ timeout: AWAY_PATIENCE })
    await tell(person, 'going home')
    assert(await page.getByText('It is your turn at the table.').isVisible(), 'The game stood still')
    await home(person)
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    await page.getByRole('region', { name: NAMES.yourMove }).waitFor()
    await pictures(person, 'home')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Whatever the table wants of somebody brings them home, and so does Escape. The server is told nothing in all this. */
  async called(browser, url) {
    const person = await sitDown(browser, url, { part: 'called', prepare: keepOwnClock })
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
      await tell(person, `home for: ${name}, in ${Math.round(took)} ms`)
      assert(took > LEAST_MS && took < MOST_MS, `It took ${Math.round(took)} ms to come home for: ${name}`)
      if (name !== 'vote') await page.getByRole('region', { name: NAMES.move }).waitFor()
    }
    assert.equal(sent.length, moves, 'The page told the server something during a journey')
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** One can still fly after a change of graphics level, and a second time, and is at the table again when the graphics card goes. */
  async again(browser, url) {
    const person = await sitDown(browser, url, { part: 'again', settings: { quality: 'medium' } }) // from here down to Low the maps change as well
    const { page, problems } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
    person.wait()
    await openCorner(person, NAMES.settings)
    await page.getByRole('radio', { name: NAMES.lowPicture }).check({ force: true })
    await page.keyboard.press('Escape')
    await sleep(1000)
    await somewhereToGo(person)
    for (const trip of ['first', 'second']) {
      await flyThere(person)
      await page.keyboard.press('Escape')
      await home(person)
      await tell(person, `home from the ${trip} journey at another level`)
      await until(() => page.evaluate(() => document.activeElement?.textContent === 'Look round the world'), 'the keyboard to have its place back')
    }
    await flyThere(person)
    await page.evaluate(() => document.querySelector('[role=img] canvas, canvas[role=img]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await home(person)
    await page.getByRole('region', { name: NAMES.move }).waitFor()
    await button(person, NAMES.lookRound).focus()
    await page.keyboard.press('Enter')
    await button(person, NAMES.seePicture).waitFor() // stills are all there is without a card
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Nothing of a place is fetched for a page that is out of sight, and the journey begins once it is looked at. */
  async hidden(browser, url) {
    const person = await sitDown(browser, url, { part: 'hidden' })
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
    await button(person, NAMES.seeWhere).waitFor() // and it is offered again
    assert.deepEqual(problems, [], 'The console')
    await person.context.close()
  },

  /** Somebody whose connection goes is told and brought home, and can go again once it is back. */
  async cut(browser, url) {
    const person = await sitDown(browser, url, { part: 'cut' })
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
    const person = await sitDown(browser, url, { part: 'failing', prepare: hurryTries })
    const { page, problems } = person
    await wantTheWorld(person)
    await somewhereToGo(person)
    person.wait()
    // the open list begins on the likely place by itself, and is not to use up its tries before anybody has asked
    const asked = Promise.withResolvers()
    await page.route('**/assets/world/**', (route) => asked.promise.then(() => route.abort()))
    const before = person.maps.length
    await button(person, NAMES.lookRound).focus()
    await page.keyboard.press('Enter')
    await button(person, NAMES.flyThere).click()
    await page.getByText(/^Getting .* ready/).waitFor()
    await pictures(person, 'getting')
    asked.resolve()
    await page.getByText(/could not be reached just now/).waitFor()
    await pictures(person, 'failed')
    const tries = person.maps.slice(before).filter((address, _, all) => address === all[0]).length
    assert.equal(tries, 2, 'It has to try again once, and then tell whoever waits')
    assert.equal(await away(person).count(), 0)
    await page.getByRole('region', { name: NAMES.move }).waitFor()
    assert.deepEqual(problems.filter((problem) => !/could not be made|Failed to load resource/.test(problem)), [], 'The console')
    await person.context.close()
  },

  /** Nothing is fetched for somebody who refused it or wants no movement, who is shown a still. */
  async spared(browser, url) {
    const refuser = await sitDown(browser, url, { part: 'spared', settings: { world: false }, viewport: SIZES.laptop })
    await sleep(5000)
    assert.equal(await button(refuser, NAMES.lookRound).count(), 0, 'There is a door to nowhere')
    const choices = refuser.page.getByRole('group', { name: NAMES.realWorld })
    const openSettings = async () => {
      if (!(await choices.isVisible())) await openCorner(refuser, NAMES.settings)
      await choices.evaluate((group) => group.scrollIntoView({ block: 'center' }))
    }
    await openSettings()
    assert.equal(await choices.getByRole('switch').count(), 2)
    await pictures(refuser, 'settings', openSettings)
    await refuser.context.close()

    const calm = await sitDown(browser, url, { part: 'spared', settings: { journeys: false }, reducedMotion: 'reduce', viewport: SIZES.laptop })
    const { page } = calm
    calm.wait() // or the real game would play on over the one that is shown here
    await button(calm, NAMES.lookRound).focus()
    await page.keyboard.press('Enter')
    await pictures(calm, 'list')
    await button(calm, NAMES.close).click()
    goOut(calm)
    calm.show(calm.state)
    await button(calm, NAMES.seeWhere).waitFor() // offered, since they want none to begin by itself
    await pictures(calm, 'offer')
    await button(calm, NAMES.seeWhere).click()
    const still = page.getByRole('complementary', { name: NAMES.aPicture })
    await until(() => still.locator('img').evaluate((image) => image.complete && image.naturalWidth > 0), 'the still')
    await pictures(calm, 'still')
    await page.keyboard.press('Escape')
    await still.waitFor({ state: 'detached' })
    calm.show({ ...calm.state, phase: 'over', winnerId: calm.id, players: calm.state.players.map((player) => (player.id === calm.id ? { ...player, dreamTurn: 1, dreamId: PLACE.placeId } : player)) })
    await button(calm, NAMES.dreamOnceMore).waitFor()
    await pictures(calm, 'over')
    await button(calm, NAMES.dreamOnceMore).click()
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
  const person = await sitDown(browser, url, { part: 'without', viewport: SIZES.laptop })
  const asked = []
  person.page.on('request', (request) => asked.push(request.url()))
  goOut(person)
  person.show(person.state)
  await sleep(5000)
  assert.equal(await person.page.getByRole('button', { name: NAMES.lookRoundOrWhere }).count(), 0)
  await openCorner(person, NAMES.settings)
  await person.page.getByRole('group', { name: NAMES.motion }).waitFor()
  assert.equal(await person.page.getByRole('group', { name: NAMES.realWorld }).count(), 0)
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
  const wanted = (name) => !only || only.split(',').includes(name)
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
