// Plays a shortened game in a real browser against the real server: npm run smoke
// First, somebody new watches the reel at /about, presses what it offers and is left with a working way into a game.
// Two people join by link, one is called back from the rules when their turn comes, and both buy their dreams and answer the press. Both see how it ended. One wins and leaves, the other reloads, and is still able to start again.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { buildPage, frontend, startServer, until, workFolder } from './serve.mjs'

const PATIENCE = 60_000 // without a graphics card, a scene that is new to the page can hold up everything else on it for half a minute
const PRESS_PATIENCE = 5_000 // a button must be seen to stay still for two pictures, and without a graphics card each can take a second
const GAME_PATIENCE = 240_000 // a whole game or the whole reel, drawn without a graphics card, on a machine that may be busy
const WORLD = /\/assets\/(world\/|Towns-)/ // the maps, and the code of the towns
const work = workFolder('tgw-smoke-')
const people = [] // everybody who has sat down, to say what each of them saw if it goes wrong

/** Somebody at the table: a browser of their own, and the latest state the server sent them. */
async function sitDown(browser, name, viewport) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width < 768 })
  await context.addInitScript(() => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true }, version: 0 })))
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { name, page, state: null, id: null, problems: [], world: [] }
  page.on('request', (request) => { if (WORLD.test(request.url())) person.world.push(request.url()) })
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') person.problems.push(message.text().slice(0, 300)) })
  page.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
    const message = JSON.parse(payload)
    if (message.type === 'joined') person.id = message.playerId
    if (message.type === 'state') person.state = message.state
  }))
  people.push(person)
  return person
}

/** What everybody was looking at when it went wrong, since nobody can look into a browser that has gone. */
async function tellWhatWasSeen() {
  for (const { name, page, state } of people.filter((person) => !person.page.isClosed())) {
    const words = await page.locator('body').innerText({ timeout: PRESS_PATIENCE }).catch((error) => error.message)
    const { width, height } = page.viewportSize()
    console.error(`${name}, on ${width} by ${height}, turn ${state?.turnNo}, ${state?.phase} ${state?.card?.kind ?? ''}:\n${words}\n`)
  }
}

const button = ({ page }, name) => page.getByRole('button', { name })
const see = ({ page }, words) => page.getByText(words).first().waitFor()

const isTheirMove = ({ state, id }) => state.phase !== 'over' && (state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id)

/**
 * Presses the last button that can be pressed, which always moves the game on, or buys the dream when that is possible. It answers only
 * the `state` that has been looked at: a slow press must not land on what came next, and put it away before anybody has read it.
 */
async function takeTurn(person, state) {
  if (person.state !== state || !isTheirMove(person)) return
  const { page } = person
  const buttons = page.getByRole('region', { name: 'Your move' }).getByRole('button')
  if (!(await buttons.count())) return // still moving: waiting on a button now could press one that turns the dream down
  const win = buttons.filter({ hasText: /^Buy (?!it|a stake)/ }).and(page.locator(':not([aria-disabled])'))
  const news = buttons.filter({ hasText: /^Carry on$/ }) // about somebody else's dream, and in the way of the roll until it is read
  const target = (await win.count()) ? win : (await news.count()) ? news : state.phase === 'roll' ? buttons.filter({ hasText: /^Roll/ }).first() : buttons.and(page.locator(':not([aria-disabled])')).last()
  const found = await target.elementHandle({ timeout: PRESS_PATIENCE }).catch(() => null)
  if (person.state !== state) return
  await found?.click({ timeout: PRESS_PATIENCE }).catch(() => {}) // the card may have moved on, and its button with it; look again
}

/** Somebody reading a sheet when their move comes is told so inside it, and one press takes them there. */
async function answerCall({ page }) {
  const sheet = page.getByRole('dialog', { name: 'How to play' })
  await sheet.getByRole('button', { name: /^(Go and|See the)/ }).click()
  await sheet.waitFor({ state: 'detached' })
}

/** On a small phone on its side, the lobby's tabs share a line with the mute button. */
async function checkSmallLobby({ page }) {
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  const tab = await page.getByRole('tab', { name: 'Your dream' }).boundingBox()
  const mute = await page.getByRole('button', { name: /sound/ }).boundingBox()
  assert(tab.x + tab.width <= mute.x, 'The mute button covers a tab')
  await page.setViewportSize(usual)
}

const facingThePress = ({ state, id }) => state.card?.publicity && !state.card.publicity.outcome && state.waiting.includes(id)

/** The words of the question decide which answer is wise, so all of it shows, with every answer below it, wherever height is short. */
async function checkQuestion({ page, state: { card } }) {
  const usual = page.viewportSize()
  const move = page.getByRole('region', { name: 'Your move' })
  const answer = (words) => move.getByRole('button').filter({ hasText: words }) // a price may follow the words
  const ends = async (what) => {
    const box = await what.boundingBox()
    return box && { top: box.y, bottom: box.y + box.height } // nothing while the panel is being laid out again
  }
  for (const [width, height, where] of [[1366, 650, 'a small laptop'], [667, 375, 'a small phone on its side']]) {
    await page.setViewportSize({ width, height })
    let parts
    await until(async () => {
      parts = await Promise.all([
        move, move.getByText(card.body), answer(card.publicity.answers[0]), answer(card.publicity.answers.at(-1)),
      ].map(ends))
      if (!parts.every(Boolean)) return false
      const [panel, story, first, last] = parts
      return panel.top <= story.top && story.bottom <= first.top && last.bottom <= panel.bottom
    }, `the whole question to show on ${where}`).catch((error) => { throw new Error(`${error.message}: ${JSON.stringify(parts)}`) })
  }
  await page.setViewportSize(usual)
}

/** The explanation of a figure is as wide as the line the figure is on, not squeezed beneath its label. */
async function checkExplanation({ page, name }) {
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  await page.getByRole('button', { name: /\d players$/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Around the table' })
  const mark = page.getByRole('button', { name: `What is ${name}?` })
  await sheet.locator(mark).click()
  const bubble = await sheet.getByRole('tooltip').boundingBox()
  const line = await sheet.locator('dl > div').filter({ has: mark }).boundingBox()
  assert(Math.abs(bubble.width - line.width) < 1, `An explanation is ${bubble.width}px wide on a line of ${line.width}px`)
  await sheet.getByRole('button', { name: 'Close' }).click()
  await page.setViewportSize(usual)
}

/** An explanation wider than its column stays within the sheet, at the widths of a phone, a tablet and a phone on its side. */
async function checkSheetEdges({ page }) {
  const usual = page.viewportSize()
  for (const [width, height] of [[390, 844], [768, 1024], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: /Money and loans/ }).click()
    const sheet = page.getByRole('dialog')
    for (const name of ['Comes in', 'Goes out', 'You owe', 'You own']) {
      await sheet.getByRole('button', { name: `What is ${name}?` }).click()
      const bubble = await sheet.getByRole('tooltip').boundingBox()
      const edges = await sheet.boundingBox()
      assert(bubble.x >= edges.x && bubble.x + bubble.width <= edges.x + edges.width, `What is ${name}? runs from ${bubble.x} for ${bubble.width}px on a screen of ${width}px`)
    }
    await sheet.getByRole('button', { name: 'Close' }).click()
  }
  await page.setViewportSize(usual)
}

/** A question about a pause shows on the smallest screens however far the move has been scrolled, and answering with the keyboard keeps the player's place. */
async function checkPause(asker, asked) {
  const { page } = asked
  const usual = page.viewportSize()
  const press = async (person, name) => {
    await button(person, name).focus()
    await person.page.keyboard.press('Enter')
  }
  const inPanel = ({ page: at }) => at.evaluate(() => Boolean(document.activeElement?.closest('section')))
  await page.setViewportSize({ width: 667, height: 375 })
  await button(asker, 'Settings').click()
  await button(asker, 'Pause the game').click()
  const question = page.getByRole('group', { name: 'A pause' })
  await question.waitFor()
  await page.getByRole('region', { name: /move$/ }).locator('> div').last().evaluate((box) => box.scrollTo(0, box.scrollHeight))
  const { y, height } = await question.boundingBox()
  assert(y >= 0 && y + height <= 375, 'A question about a pause is out of sight')
  await press(asked, 'Pause')
  await see(asked, 'The game is paused')
  await until(() => inPanel(asked), 'the keyboard to stay with the pause')
  await press(asked, 'Resume the game')
  await until(() => !asked.state.pause, 'the game to go on')
  await until(() => inPanel(asked), 'the keyboard to stay with the move')
  await page.setViewportSize(usual)
}

/** Opens the reel from the welcome screen and presses its buttons to the end. It keeps still in these browsers, so Next moves it on. */
async function watchReel(browser, url) {
  const eve = await sitDown(browser, 'Eve', { width: 1440, height: 900 })
  const { page, problems } = eve
  let sockets = 0
  page.on('websocket', () => { sockets++ })
  await page.goto(url)
  await button(eve, /^New here/).click()
  await page.waitForURL('**/about')
  const presses = ['Roll the die', 'Leave it', 'Ring the bell', 'Go for dinner', /^Buy A winter/]
  const card = page.locator('[data-live] button')
  let pressed = 0
  await until(async () => {
    if (await button(eve, 'Watch again').isVisible()) return true
    const wanted = pressed < presses.length && card.filter({ hasText: presses[pressed] })
    if (wanted && await wanted.isVisible() && await wanted.isEnabled()) {
      const words = () => page.locator('[aria-live]').textContent()
      const before = await words()
      await until(async () => { // a card that has only just come out ignores a press, in case it was meant for the last one
        await wanted.click({ timeout: PRESS_PATIENCE }).catch(() => {})
        return (await words()) !== before
      }, 'an answer to the press')
      pressed++
    } else if (!(await card.count())) await button(eve, 'Next').click()
  }, 'the end of the reel', GAME_PATIENCE)
  assert.equal(pressed, presses.length, 'The reel did not offer everything there is to press')
  assert.equal(sockets, 0, 'The reel opened a socket')
  assert.equal(await page.title(), 'How it works | To Good Wealth')

  await button(eve, 'Create a game').click()
  await page.waitForURL(url)
  await page.getByLabel('Your name').fill('Eve')
  await button(eve, 'Create a game').click()
  await until(() => eve.state?.phase === 'lobby', 'a lobby after the reel')
  assert.deepEqual(problems, [], "Eve's console")
  assert.deepEqual(eve.world, [], 'The reel fetched a map')
  await page.context().close()
}

/** Whoever's move it is reads that the last lap has been called, once they have read about the dream that brought it. */
async function hearOfLastLap(person) {
  const { page, name } = person
  await until(async () => {
    if (await page.getByText(/reached the flag$|^The last lap$/).first().isVisible()) return true
    await button(person, /^Carry on$/).click({ timeout: PRESS_PATIENCE }).catch(() => {}) // the dream comes first
  }, `${name} to be told of the last lap`)
}

async function play(browser, url) {
  const ada = await sitDown(browser, 'Ada', { width: 1440, height: 900 })
  await ada.page.goto(url)
  await ada.page.getByLabel('Your name').fill('Ada')
  await button(ada, 'Create a game').click()
  await until(() => ada.state, 'the lobby')

  const bea = await sitDown(browser, 'Bea', { width: 390, height: 844 })
  await bea.page.goto(`${url}play/${ada.state.code}`)
  await bea.page.getByLabel('Your name').fill('Bea')
  await button(bea, `Join game ${ada.state.code}`).click()
  await until(() => ada.state.players.length === 2, 'Bea to join')
  await checkSmallLobby(ada)
  assert(await button(ada, 'Start the game').isDisabled(), 'Ada could start while Bea was still choosing')
  await button(bea, "I'm ready").click()
  await button(ada, 'Start the game').click()
  await until(() => ada.state.phase !== 'lobby', 'the game to start')

  const first = [ada, bea].find(({ id }) => id === ada.state.turnId)
  for (const person of [ada, bea]) {
    await see(person, 'drawn at random')
    await button(person, 'Carry on').click()
  }
  await see(first, 'Welcome to The Good Life')
  let reader = first === ada ? bea : ada
  await checkSheetEdges(reader)
  await checkPause(first, reader)
  await button(reader, 'How to play').click()
  let questioned = false
  let told = false
  const lapped = new Set()
  let chose = false
  await until(async () => {
    for (const person of [ada, bea]) {
      const { state } = person
      if (!told && state.players.some(({ dreamTurn }) => dreamTurn)) {
        await Promise.all([ada, bea].map((each) => see(each, /^(You won your|(Ada|Bea) won their) dream$/)))
        told = true
      }
      if (person === reader) {
        if (!isTheirMove(person)) continue
        await answerCall(person)
        reader = null
      }
      if (!lapped.has(person) && person.state.closing && isTheirMove(person)) {
        await hearOfLastLap(person)
        lapped.add(person)
      }
      if (!questioned && facingThePress(person)) {
        await checkQuestion(person)
        await checkExplanation(person)
        questioned = true
      }
      if (!chose && person.state.card?.kind === 'last' && isTheirMove(person)) {
        await see(person, 'Keep it running')
        chose = true
      }
      await takeTurn(person, state)
    }
    return ada.state.phase === 'over'
  }, 'somebody to win', GAME_PATIENCE)
  assert(!reader, 'Nobody was called back from a sheet')
  assert(told, 'Nobody was told what winning takes after the first dream')
  assert.equal(lapped.size, 2, 'Somebody was not told of the last lap')
  assert(questioned, 'Nobody was asked anything by the press')
  assert(chose, 'Nobody was asked what becomes of it all')

  const [winner, other] = ada.state.winnerId === ada.id ? [ada, bea] : [bea, ada]
  for (const person of [ada, bea]) {
    await see(person, 'The last day')
    await button(person, 'Skip to the results').click()
  }
  await see(winner, /^You win with \d+ points/)
  await button(winner, 'Leave').click()
  await see(winner, 'Free to play')
  await winner.page.context().close() // its scene would go on being drawn, and the other page needs the machine
  await see(other, 'The winner has left the table.')
  await other.page.reload()
  await see(other, new RegExp(`^${winner.name} wins`)) // and is not shown the ending again
  await button(other, 'Play again together').click()
  await until(() => other.state.phase === 'lobby', 'the lobby after a rematch')
  await button(other, 'Add a bot').click()
  await until(() => other.state.players.length === 2, 'a bot')
  await button(other, 'Start the game').click()
  await other.page.getByRole('region', { name: /move$/ }).waitFor()
  for (const { name, problems, world } of [ada, bea]) {
    assert.deepEqual(problems, [], `${name}'s console`)
    assert.deepEqual(world, [], `${name} fetched a map that nothing asked for`) // once something may, none before the board is drawn
  }
}

let server
let browser
try {
  execFileSync('node', ['tools/licences.mjs', '--check'], { cwd: frontend, stdio: 'inherit' })
  // with the invented maps, so that there is something to be fetched too early
  const page = buildPage(work.path, join(frontend, 'world/test'))
  assert(existsSync(join(page, 'assets/world')), 'The page was built without its maps')
  server = await startServer({ page, work: work.path, tags: 'smoke' })
  // Drawn without a graphics card, as in CI, unless told which one to use: SMOKE_ANGLE=d3d11 on Windows, or metal on a Mac.
  const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  await watchReel(browser, server.url)
  await play(browser, server.url)
  console.log('The whole journey works.')
} catch (error) {
  await tellWhatWasSeen()
  throw error
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
