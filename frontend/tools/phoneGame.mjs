// Plays a whole game between two people on phones, one upright and one on its side, by touch alone and with four bots: npm run smoke:phones
// From the first page to the podium and the rematch, with whatever a phone could get in the way of between them. The settings are those of botGame.mjs.
import assert from 'node:assert/strict'
import { devices } from 'playwright'
import { chosenBrowser, launch } from './browsers.mjs'
import { lifeline } from './lifeline.mjs'
import { NAMES } from './names.mjs'
import { button, isTheirMove, openCorner, openThing, PRESS_PATIENCE, see, sitDown, takePicture, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, startServer, until, workFolder } from './serve.mjs'
import { checkTouch } from './touch.mjs'

const GAME_PATIENCE = 6 * 60_000
const UPRIGHT = { width: 390, height: 664 } // an iPhone with the bars of its browser showing
const SIDEWAYS = { width: 844, height: 390 }
const SMALL = { width: 360, height: 740 }
const DOUBLE_TAP = 600 // a sheet ignores a press this soon after it has opened, in case it is the second half of a double tap
const engine = chosenBrowser()
const { userAgent } = devices[engine === 'webkit' ? 'iPhone 14' : 'Pixel 7']

const sitWithPhone = (browser, name, viewport) => sitDown(browser, name, viewport, {
  hasTouch: true,
  ...(engine !== 'firefox' && { isMobile: true, userAgent }), // Playwright has no phones in Firefox
})
const tap = async (person, name) => button(person, name).first().tap()
const me = ({ state, id }) => state.players.find((player) => player.id === id)
const sheetOf = ({ page }) => page.getByRole('dialog').last()
const closeSheet = async (person) => {
  const sheets = await person.page.getByRole('dialog').count()
  await sheetOf(person).getByRole('button', { name: NAMES.close }).tap()
  await until(async () => (await person.page.getByRole('dialog').count()) < sheets, 'a sheet to close')
}

let taken = 0
async function look(person, where) {
  await takePicture(person, `${engine} phones ${String(++taken).padStart(2, '0')} ${person.name} ${where}`)
  const { across, width } = await person.page.evaluate(() => ({ across: document.documentElement.scrollWidth, width: innerWidth }))
  assert(across <= width, `${where} is ${across}px across on a screen of ${width}px`)
  await checkTouch(person, `${where} for ${person.name}`)
}

const dearest = ({ state }) => Math.max(...state.companies.map(({ price }) => price))
const canBuyTwo = (person) => person.state.companies?.length > 0 && me(person).cash >= 2 * dearest(person)

/** Shares may be bought while somebody else plays, by typing how many. What others do may take the cash for them meanwhile, and the button with it: then this is for later. */
async function buyShares(person) {
  await tap(person, NAMES.shares)
  const box = sheetOf(person).getByRole('textbox').first()
  await box.tap()
  await box.fill('2')
  await look(person, 'the stock market')
  const held = () => me(person).holdings.filter(({ kind }) => kind === 'shares').reduce((sum, { qty }) => sum + qty, 0)
  const before = held()
  const pressed = await sheetOf(person).getByRole('button', { name: NAMES.buyTwo }).first().tap({ timeout: PRESS_PATIENCE }).then(() => true, () => false)
  const bought = await until(() => held() === before + 2 || (!canBuyTwo(person) && 'too late'), pressed ? 'two shares' : 'a button to buy two shares, with the money for them')
  await closeSheet(person)
  return bought === true
}

/** A phone with a card out has the bank book in reach and not the shares, which the book leads to. What is closed then gives the card back. */
async function readMarketFromCard(person) {
  const title = person.state.card.title
  await openThing(person, NAMES.money, { touch: true })
  await sheetOf(person).getByRole('tab', { name: NAMES.moreOfBook }).tap()
  await sheetOf(person).getByRole('button', { name: NAMES.marketInBook }).tap()
  await sheetOf(person).getByRole('heading', { name: NAMES.shares }).waitFor()
  await look(person, 'the market, with a card out')
  await closeSheet(person)
  await person.page.getByRole('region', { name: NAMES.yourMove }).getByText(title).first().waitFor()
}

/** Whoever is first out of The Grind has nobody to hire people from, and cannot afford the other way. The next one can. */
const canGrow = (person) => me(person).holdings.some(({ ways = [] }) => ways.some(({ cost }) => cost <= me(person).cash))

/** Has a business grown, which the balance sheet offers before a roll. */
async function grow(person) {
  await openThing(person, NAMES.money, { touch: true })
  await look(person, 'the balance sheet')
  await sheetOf(person).getByRole('tab', { name: NAMES.whatYouOwn }).tap()
  await look(person, 'what is owned')
  await sheetOf(person).getByRole('button', { name: NAMES.growOrDoUp }).first().tap()
  const opened = Date.now()
  await look(person, 'what can be done with it')
  const looked = Date.now() - opened
  await person.page.waitForTimeout(DOUBLE_TAP)
  await sheetOf(person).getByRole('listitem').getByRole('button').and(person.page.locator(':not([aria-disabled])')).first().tap()
  const pressed = Date.now()
  await until(() => me(person).holdings.some(({ stage, works }) => stage || works), 'one press to have something grown')
  console.log(`Grown ${Date.now() - pressed} ms after one press, on a sheet looked at for ${looked} ms`)
  await closeSheet(person)
}

/** One asks, the other agrees, and either may go on. */
async function pause(asker, asked) {
  await openCorner(asker, NAMES.settings)
  await look(asker, 'the settings')
  await tap(asker, NAMES.pauseGame)
  await asked.page.getByRole('group', { name: NAMES.aPause }).waitFor()
  await look(asked, 'a question about a pause')
  await tap(asked, NAMES.pause)
  await see(asker, 'The game is paused')
  await look(asker, 'a pause')
  await tap(asker, NAMES.resume)
  await until(() => !asked.state.pause, 'the game to go on')
}

/** What only looks better does not come, as when the line is cut in the middle of it. The page stays as it is all the same, or whatever lies open would vanish with it. */
async function withoutExtras({ page, problems }) {
  const [extras, grumbles, before] = [/\/assets\/(Extras|Movement)-[^/]*\.js$/, /^Failed to load resource|^Loading failed for the module|^Loading module from/, problems.length]
  let refused = 0
  await page.route(extras, (route) => { refused++; return route.abort() })
  await page.evaluate(() => { window.samePage = true })
  const stayed = () => page.evaluate(() => window.samePage === true)
  return {
    stayed,
    /** Either it is asked for again, or a browser that never asks twice has it offered in words. */
    async back() {
      assert(refused > 0, 'Nothing was asked for that could have been missing')
      await page.unroute(extras)
      const words = page.getByText(NAMES.didNotLoad)
      const how = await until(async () => {
        assert(await stayed(), 'The page reloaded itself for something that the game can do without')
        if (await words.count()) return 'offered in words'
        return await page.evaluate(() => performance.getEntriesByType('resource').some(({ name, responseStatus, transferSize }) => /\/Extras-[^/]*\.js$/.test(name) && (responseStatus === 200 || transferSize > 0))) && 'asked for again'
      }, 'what did not load')
      if (how === 'offered in words') {
        if (await words.isVisible()) await words.locator('..').getByRole('button', { name: 'Dismiss' }).tap({ timeout: 10_000 }).catch(async (error) => { if (await words.isVisible()) throw error /* they go by themselves too */ }) // or a card or a question lies where they would
      }
      problems.push(...problems.splice(before).filter((line) => !grumbles.test(line)))
      console.log(`What did not load was ${how}`)
    },
  }
}

/** A locked phone hides the page and lets its line go. Unlocked, it finds its seat again by itself. */
async function lock(person, line) {
  const hide = (hidden) => person.page.evaluate((away) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => away })
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (away ? 'hidden' : 'visible') })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await openCorner(person, NAMES.help)
  await hide(true)
  const before = person.problems.length
  line.cut()
  await sheetOf(person).getByText(/^Connection lost/).waitFor() // which the sheet would otherwise cover
  await look(person, 'a lost line')
  line.mend()
  person.state = null
  await hide(false)
  await until(() => person.state, 'the game after the phone was locked')
  await until(async () => !(await person.page.getByText(/^Connection lost/).count()), 'the words about the line to go')
  await closeSheet(person)
  // whatever was on its way as the line was cut, which a browser grumbles about, and which is asked for again
  person.problems.push(...person.problems.splice(before).filter((words) => !/^(Failed to load resource|A part of the towns could not be fetched)/.test(words)))
}

/** The first of them to have a turn asks to finish early, and the other agrees. */
async function vote(both) {
  const asker = await until(async () => {
    if (both[0].state.closing) return 'nobody' // a bot can be at its dream before either of them has had a turn, and then there is nothing to ask
    for (const person of both) {
      if (person.state.phase === 'roll' && person.state.turnId === person.id) return person
      await takeTurn(person, person.state, { touch: true })
    }
    return false
  }, 'a turn in the rematch', GAME_PATIENCE)
  if (asker === 'nobody') return
  const asked = both.find((person) => person !== asker)
  // the opening page, and before it the news of a bot that has won its dream already
  await until(async () => {
    if (await asker.page.getByRole('button', { name: NAMES.roll }).count()) return true
    if (await asker.page.getByRole('button', { name: NAMES.carryOn }).count()) await tap(asker, NAMES.carryOn)
    return false
  }, 'the turn itself')
  await tap(asker, NAMES.race)
  await tap(asker, NAMES.finishEarly)
  await look(asker, 'finishing early')
  await tap(asker, NAMES.askEverybody)
  await asked.page.getByRole('group', { name: NAMES.callingTime }).waitFor()
  await look(asked, 'a vote')
  await tap(asked, NAMES.agree)
  await until(() => asked.state.closing, 'the last lap')
}

/** Turning a phone round keeps whatever is open and everything that was typed. */
async function turnRound(person, viewport) {
  await openCorner(person, NAMES.help)
  await person.page.setViewportSize(viewport)
  await look(person, 'how to play, turned round')
  await closeSheet(person)
  await look(person, 'the game, turned round')
}

async function play(browser, server) {
  const line = await lifeline(server)
  const ada = await sitWithPhone(browser, 'Wilhelmina Featherst', UPRIGHT)
  const bea = await sitWithPhone(browser, 'Bartholomew-Alexande', SIDEWAYS)
  const both = [ada, bea]
  try {
    await ada.page.goto(line.url)
    await ada.page.getByLabel(NAMES.yourName).fill(ada.name)
    await look(ada, 'the first page')
    await tap(ada, NAMES.create)
    await until(() => ada.state, 'the lobby')
    await bea.page.goto(`${server}play/${ada.state.code}`)
    await bea.page.getByLabel(NAMES.yourName).fill(bea.name)
    await look(bea, 'an invitation')
    await tap(bea, NAMES.joinGame)
    await until(() => bea.state, 'a seat')
    for (let bots = 1; bots <= 4; bots++) {
      await tap(ada, NAMES.addBot)
      await until(() => ada.state.players.length === 2 + bots, 'a bot')
    }
    const extras = await withoutExtras(ada)
    for (const person of both) {
      await look(person, 'the lobby')
      await person.page.getByRole('tab', { name: NAMES.dreamPage }).tap()
      await look(person, 'the dreams')
      await tap(person, NAMES.pickOne)
    }
    await tap(bea, "I'm ready")
    await tap(ada, NAMES.start)
    await until(() => ada.state.phase !== 'lobby', 'the game to start')
    for (const person of both) {
      await person.page.getByRole('region', { name: NAMES.move }).waitFor()
      await look(person, 'the opening')
      await tap(person, NAMES.carryOn)
    }

    const done = new Set()
    const once = async (what, act) => {
      if (done.has(what)) return
      done.add(what)
      if (await act() === false) done.delete(what)
    }
    await pause(bea, ada)
    await lock(ada, line)
    await turnRound(ada, SIDEWAYS) // a sheet is open, and then closed, while something is still missing
    await extras.back()
    await turnRound(ada, SMALL)
    await until(async () => {
      for (const person of both) {
        const other = person === ada ? bea : ada
        const { state } = person
        if (state.phase === 'over') continue
        const out = me(person).ring === 'outer'
        if (state.phase === 'roll' && state.turnId === person.id) {
          if (canGrow(person)) await once('something grown', () => grow(person))
          await once(`${person.name} rolls`, () => look(person, 'a roll'))
        }
        if (out && state.turnId !== person.id && !isTheirMove(person) && canBuyTwo(person)) await once('shares in the turn of somebody else', () => buyShares(person))
        const kind = state.card?.kind
        if (kind && isTheirMove(person) && person.state === state && await person.page.getByRole('region', { name: NAMES.yourMove }).getByRole('button').count()) {
          await once(`${person.name} ${kind}`, () => look(person, `the card ${kind}`))
          if (person === ada && !state.card.taken && state.companies?.length && await button(ada, NAMES.money).count() && !(await button(ada, NAMES.shares).count())) await once('the market from a card', () => readMarketFromCard(ada))
        }
        await takeTurn(person, person.state, { touch: true })
      }
      if (both.every(({ state }) => state.phase === 'over')) return true
    }, 'the end of the game', GAME_PATIENCE)
    assert(done.has('shares in the turn of somebody else'), 'Nobody bought shares while somebody else played')
    assert(done.has('the market from a card'), 'Nobody went from a card to the market')
    console.log(`Looked at ${taken} things, with ${[...done].join(', ')}`)

    assert(await extras.stayed(), 'The page reloaded itself in the middle of the game')
    for (const person of both) {
      await see(person, 'The last day')
      await look(person, 'the last day')
      await tap(person, NAMES.skipToResults)
      await person.page.getByRole('list', { name: NAMES.podium }).waitFor()
      await look(person, 'the podium')
    }
    await tap(ada, NAMES.playAgain)
    await until(() => both.every(({ state }) => state.phase === 'lobby'), 'the lobby after a rematch')
    await tap(bea, "I'm ready")
    await tap(ada, NAMES.start)
    await until(() => both.every(({ state }) => state.phase !== 'lobby'), 'the rematch')
    await vote(both)
    for (const { name, problems } of both) assert.deepEqual(problems.filter((words) => !/WebSocket|wss?:\/\//.test(words)), [], `${name}'s console`)
  } finally {
    line.close()
  }
}

const work = workFolder('tgw-phones-')
let server
let browser
try {
  server = await startServer({ page: buildPage(work.path), work: work.path, tags: 'smoke' })
  browser = await launch(engine)
  console.log(`In ${engine} ${browser.version()}`)
  await play(browser, server.url)
  console.log('The whole game works on phones.')
} catch (error) {
  await tellWhatWasSeen(`${engine} phones`)
  throw error
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
