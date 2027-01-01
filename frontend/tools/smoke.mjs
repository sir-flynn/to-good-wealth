// Plays a shortened game in a real browser against the real server: npm run smoke
// First, somebody new watches the reel at /about, presses what it offers and is left with a working way into a game.
// Two people join by link, one is called back from the rules when their turn comes, and both buy their dreams and answer the press. Both see how it ended. One wins and leaves, the other reloads, and is still able to start again.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { chosenBrowser, launch } from './browsers.mjs'
import { NAMES } from './names.mjs'
import { button, isTheirMove, openCorner, openThing, PRESS_PATIENCE, see, sitDown, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, frontend, startServer, until, workFolder } from './serve.mjs'

const GAME_PATIENCE = 240_000 // a whole game or the whole reel, drawn without a graphics card, on a machine that may be busy
const engine = chosenBrowser()
const work = workFolder('tgw-smoke-')

/** Somebody reading a sheet when their move comes is told so inside it, and one press takes them there. */
async function answerCall({ page }) {
  const sheet = page.getByRole('dialog', { name: NAMES.help })
  await sheet.getByRole('button', { name: NAMES.ofTheHelp }).click()
  await sheet.waitFor({ state: 'detached' })
}

/** On a small phone on its side, the lobby's tabs share a line with the mute button. */
async function checkSmallLobby({ page }) {
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  const tab = await page.getByRole('tab', { name: NAMES.dreamTab }).boundingBox()
  const mute = await page.getByRole('button', { name: NAMES.sound }).boundingBox()
  assert(tab.x + tab.width <= mute.x, 'The mute button covers a tab')
  await page.setViewportSize(usual)
}

const facingThePress = ({ state, id }) => state.card?.publicity && !state.card.publicity.outcome && state.waiting.includes(id)

/** This dream adds a fourth answer to the questions from the press, which leaves the least room for the question. */
async function chooseInvisibleHouse(person) {
  const { page } = person
  await page.getByRole('tab', { name: NAMES.dreamTab }).click()
  await page.getByRole('radio', { name: NAMES.aDream }).click({ force: true }) // the server's answer is what marks it
  await until(() => person.state.players.find(({ id }) => id === person.id).dreamId === 'invisible-house', 'the dream')
}

/** The words of the question decide which answer is wise, so all of it shows, with every answer below it, wherever height is short. */
async function checkQuestion({ page, state: { card } }) {
  const usual = page.viewportSize()
  const move = page.getByRole('region', { name: NAMES.yourMove })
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
    }, `the whole of “${card.title}” to show on ${where}`).catch((error) => { throw new Error(`${error.message}: ${JSON.stringify(parts)}`) })
  }
  await page.setViewportSize(usual)
}

/** The explanation of a figure is as wide as the line the figure is on, not squeezed beneath its label. */
async function checkExplanation({ page }) {
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 1366, height: 768 }) // a phone with a card out has only what the card is about
  await page.getByRole('button', { name: NAMES.shares }).click()
  await page.setViewportSize({ width: 667, height: 375 })
  const sheet = page.getByRole('dialog')
  const mark = page.getByRole('button', { name: NAMES.cashLeft })
  await sheet.locator(mark).first().click()
  const bubble = await sheet.getByRole('tooltip').boundingBox()
  const line = await sheet.locator('dl > div').filter({ has: mark }).first().boundingBox()
  assert(Math.abs(bubble.width - line.width) < 1, `An explanation is ${bubble.width}px wide on a line of ${line.width}px`)
  await sheet.getByRole('button', { name: NAMES.close }).click()
  await page.setViewportSize(usual)
}

/** An explanation wider than its column stays within the sheet, at the widths of a phone, a tablet and a phone on its side. */
async function checkSheetEdges(person) {
  const { page } = person
  const usual = page.viewportSize()
  for (const [width, height] of [[390, 844], [768, 1024], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await openThing(person, NAMES.money)
    const sheet = page.getByRole('dialog')
    for (const name of ['Comes in', 'Goes out', 'You owe', 'You own']) {
      const page2 = sheet.getByRole('tab', { name: NAMES.whatYouOwn }) // which a phone has to itself
      if (name === 'You owe' && await page2.count()) await page2.click()
      await sheet.getByRole('button', { name: `What is ${name}?` }).click()
      const bubble = await sheet.getByRole('tooltip').boundingBox()
      const edges = await sheet.boundingBox()
      assert(bubble.x >= edges.x && bubble.x + bubble.width <= edges.x + edges.width, `What is ${name}? runs from ${bubble.x} for ${bubble.width}px on a screen of ${width}px`)
    }
    await sheet.getByRole('button', { name: NAMES.close }).click()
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
  await openCorner(asker, NAMES.settings)
  await button(asker, NAMES.pauseGame).click()
  const question = page.getByRole('group', { name: NAMES.aPause })
  await question.waitFor()
  await page.getByRole('region', { name: NAMES.move }).locator('[data-card] > div').last().evaluate((box) => box.scrollTo(0, box.scrollHeight))
  const { y, height } = await question.boundingBox()
  assert(y >= 0 && y + height <= 375, 'A question about a pause is out of sight')
  await press(asked, NAMES.pause)
  await see(asked, 'The game is paused')
  await until(() => inPanel(asked), 'the keyboard to stay with the pause')
  await press(asked, NAMES.resume)
  await until(() => !asked.state.pause, 'the game to go on')
  await until(() => inPanel(asked), 'the keyboard to stay with the move')
  await page.setViewportSize(usual)
}

/** A window made wide has other buttons in its corner, and what the one that was there has opened stays. */
async function checkWider(person) {
  const { page } = person
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  await button(person, NAMES.corner).click()
  await page.getByRole('dialog').waitFor()
  await page.setViewportSize(usual)
  await button(person, NAMES.corner).waitFor({ state: 'detached' })
  await page.getByRole('dialog').getByRole('button', { name: NAMES.close }).click()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
}

/** Opens the reel from the welcome screen and presses its buttons to the end. It keeps still in these browsers, so Next moves it on. */
async function watchReel(browser, url) {
  const eve = await sitDown(browser, 'Eve', { width: 1440, height: 900 })
  const { page, problems } = eve
  let sockets = 0
  page.on('websocket', () => { sockets++ })
  await page.goto(url)
  await button(eve, NAMES.newHere).click()
  await page.waitForURL('**/about')
  const presses = ['Roll the die', 'Leave it', 'Ring the bell', 'Go for dinner', /^Buy A winter/]
  const card = page.locator('[data-live] button')
  let pressed = 0
  await until(async () => {
    if (await button(eve, NAMES.watchAgain).isVisible()) return true
    const wanted = pressed < presses.length && card.filter({ hasText: presses[pressed] })
    if (wanted && await wanted.isVisible() && await wanted.isEnabled()) {
      const words = () => page.locator('[aria-live]').textContent()
      const before = await words()
      await until(async () => { // a card that has only just come out ignores a press, in case it was meant for the last one
        await wanted.click({ timeout: PRESS_PATIENCE }).catch(() => {})
        return (await words()) !== before
      }, 'an answer to the press')
      pressed++
    } else if (!(await card.count())) await button(eve, NAMES.next).click()
  }, 'the end of the reel', GAME_PATIENCE)
  assert.equal(pressed, presses.length, 'The reel did not offer everything there is to press')
  assert.equal(sockets, 0, 'The reel opened a socket')
  assert.equal(await page.title(), 'How it works | To Good Wealth')

  await button(eve, NAMES.create).click()
  await page.waitForURL(url)
  await page.getByLabel(NAMES.yourName).fill('Eve')
  await button(eve, NAMES.create).click()
  await until(() => eve.state?.phase === 'lobby', 'a lobby after the reel')
  assert.deepEqual(problems, [], "Eve's console")
  assert.deepEqual([...eve.maps, ...eve.towns], [], 'The reel fetched a map or the towns')
  await page.context().close()
}

/** Whoever's move it is reads that the last lap has been called, once they have read about the dream that brought it. */
async function hearOfLastLap(person) {
  const { page, name } = person
  await until(async () => {
    if (await page.getByText(/reached the flag$|^The last lap$/).first().isVisible()) return true
    await button(person, NAMES.carryOnAlone).click({ timeout: PRESS_PATIENCE }).catch(() => {}) // the dream comes first
  }, `${name} to be told of the last lap`)
}

async function play(browser, url) {
  const ada = await sitDown(browser, 'Ada', { width: 1440, height: 900 })
  await ada.page.goto(url)
  await ada.page.getByLabel(NAMES.yourName).fill('Ada')
  await button(ada, NAMES.create).click()
  await until(() => ada.state, 'the lobby')

  const bea = await sitDown(browser, 'Bea', { width: 390, height: 844 })
  await bea.page.goto(`${url}play/${ada.state.code}`)
  await bea.page.getByLabel(NAMES.yourName).fill('Bea')
  await button(bea, `Join game ${ada.state.code}`).click()
  await until(() => ada.state.players.length === 2, 'Bea to join')
  await checkSmallLobby(ada)
  assert(await button(ada, NAMES.start).isDisabled(), 'Ada could start while Bea was still choosing')
  await chooseInvisibleHouse(bea)
  await button(bea, "I'm ready").click()
  await button(ada, NAMES.start).click()
  await until(() => ada.state.phase !== 'lobby', 'the game to start')

  const first = [ada, bea].find(({ id }) => id === ada.state.turnId)
  for (const person of [ada, bea]) {
    await see(person, 'drawn at random')
    await button(person, NAMES.carryOn).click()
  }
  await see(first, 'Welcome to The Good Life')
  let reader = first === ada ? bea : ada
  await checkSheetEdges(reader)
  await checkPause(first, reader)
  await checkWider(ada)
  await openCorner(reader, NAMES.help)
  const questioned = new Set()
  let told = false
  const lapped = new Set()
  let chose = false
  await until(async () => {
    for (const person of [ada, bea]) {
      const { state } = person
      if (!told && person.state.players.some(({ dreamTurn }) => dreamTurn)) {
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
      if (!questioned.has(person) && facingThePress(person)) {
        await checkQuestion(person)
        if (!questioned.size) await checkExplanation(person)
        questioned.add(person)
        console.log(`${person.name} was asked something with ${person.state.card.publicity.answers.length} answers`)
      }
      if (!chose && person.state.card?.kind === 'last' && isTheirMove(person)) {
        await until(async () => {
          if (await person.page.getByText('Keep it running').first().isVisible()) return true
          await button(person, NAMES.carryOnAlone).click({ timeout: PRESS_PATIENCE }).catch(() => {}) // that the last lap has been called comes first
        }, `${person.name} to be asked what becomes of it all`)
        chose = true
      }
      await takeTurn(person, state)
    }
    return ada.state.phase === 'over'
  }, 'somebody to win', GAME_PATIENCE)
  assert(!reader, 'Nobody was called back from a sheet')
  assert(told, 'Nobody was told what winning takes after the first dream')
  assert.equal(lapped.size, 2, 'Somebody was not told of the last lap')
  assert(questioned.size, 'Nobody was asked anything by the press')
  assert(chose, 'Nobody was asked what becomes of it all')

  const [winner, other] = ada.state.winnerId === ada.id ? [ada, bea] : [bea, ada]
  for (const person of [ada, bea]) {
    await see(person, 'The last day')
    await button(person, NAMES.skipToResults).click()
  }
  await see(winner, /^You win with \d+ points/)
  await button(winner, NAMES.leave).click()
  await see(winner, 'Free to play')
  await winner.page.context().close() // its scene would go on being drawn, and the other page needs the machine
  await see(other, 'The winner has left the table.')
  await other.page.reload()
  await see(other, new RegExp(`^${winner.name} wins`)) // and is not shown the ending again
  await button(other, NAMES.playAgain).click()
  await until(() => other.state.phase === 'lobby', 'the lobby after a rematch')
  await button(other, NAMES.addBot).click()
  await until(() => other.state.players.length === 2, 'a bot')
  await button(other, NAMES.start).click()
  await other.page.getByRole('region', { name: NAMES.move }).waitFor()
  for (const { name, problems, maps, towns } of [ada, bea]) {
    assert.deepEqual(problems, [], `${name}'s console`)
    assert.deepEqual(maps, [], `${name} fetched a map that nothing asked for`) // once something may, none before the board is drawn
    // nothing draws towns without a graphics card, but WebKit never says that it has none
    if (engine !== 'webkit') assert.deepEqual(towns, [], `${name} fetched the towns to draw them without a graphics card`)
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
  browser = await launch(engine)
  console.log(`In ${engine} ${browser.version()}`)
  await watchReel(browser, server.url)
  await play(browser, server.url)
  console.log('The whole journey works.')
} catch (error) {
  await tellWhatWasSeen(engine)
  throw error
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
